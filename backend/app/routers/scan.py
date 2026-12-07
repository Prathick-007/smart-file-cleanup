import os
import asyncio
import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db, SessionLocal
from app.models.scan import ScanJob
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.scan import ScanStartRequest, ScanStatusResponse, FolderBrowseItem
from app.services.auth_service import get_current_user
from app.services.duplicate_detector import duplicate_service
from app.services.websocket_manager import ws_manager
from app.utils.formatting import format_bytes
from app.utils.file_categorizer import categorize_file
from app.utils.hashing import compute_file_hash

router = APIRouter(prefix="/scan", tags=["Scan Control"])

# In-memory scan control state (scan_id -> status flag)
scan_states = {}

def run_background_scan(scan_id: int, user_id: int, target_folder: str, recursive: bool, exclude_exts: List[str], ignore_hidden: bool, min_size: int, hash_algo: str):
    db = SessionLocal()
    scan = db.query(ScanJob).filter(ScanJob.id == scan_id).first()
    if not scan:
        db.close()
        return

    scan.status = "scanning"
    scan.start_time = datetime.datetime.utcnow()
    db.commit()

    exclude_set = {ext.lower().lstrip(".") for ext in exclude_exts} if exclude_exts else set()
    all_discovered_files = []

    try:
        if os.path.exists(target_folder) and os.path.isdir(target_folder):
            if recursive:
                for root, dirs, filenames in os.walk(target_folder):
                    if ignore_hidden:
                        dirs[:] = [d for d in dirs if not d.startswith(".")]
                    for fname in filenames:
                        if ignore_hidden and fname.startswith("."):
                            continue
                        ext = fname.rsplit(".", 1)[1].lower() if "." in fname else ""
                        if ext in exclude_set:
                            continue
                        full_path = os.path.join(root, fname)
                        try:
                            sz = os.path.getsize(full_path)
                            if sz >= min_size:
                                all_discovered_files.append((full_path, fname, ext, sz, root))
                        except (PermissionError, OSError):
                            continue
            else:
                for fname in os.listdir(target_folder):
                    full_path = os.path.join(target_folder, fname)
                    if os.path.isfile(full_path):
                        if ignore_hidden and fname.startswith("."):
                            continue
                        ext = fname.rsplit(".", 1)[1].lower() if "." in fname else ""
                        if ext in exclude_set:
                            continue
                        try:
                            sz = os.path.getsize(full_path)
                            if sz >= min_size:
                                all_discovered_files.append((full_path, fname, ext, sz, target_folder))
                        except (PermissionError, OSError):
                            continue

        total_files = len(all_discovered_files)
        scan.total_files = total_files
        db.commit()

        processed_records = []
        start_ts = datetime.datetime.utcnow()
        total_size_acc = 0

        for idx, (fpath, fname, ext, sz, fdir) in enumerate(all_discovered_files, 1):
            # Check pause / stop signals
            current_state = scan_states.get(scan_id, "scanning")
            while current_state == "paused":
                import time
                time.sleep(1)
                current_state = scan_states.get(scan_id, "scanning")
                scan.status = "paused"
                db.commit()

            if current_state == "stopped":
                scan.status = "stopped"
                scan.end_time = datetime.datetime.utcnow()
                db.commit()
                return

            cat, _ = categorize_file(fname)
            total_size_acc += sz
            
            # File metadata
            try:
                mtime = datetime.datetime.fromtimestamp(os.path.getmtime(fpath))
                ctime = datetime.datetime.fromtimestamp(os.path.getctime(fpath))
            except Exception:
                mtime = datetime.datetime.utcnow()
                ctime = datetime.datetime.utcnow()

            # Record file in database (or update existing)
            existing_rec = db.query(FileRecord).filter(FileRecord.path == fpath, FileRecord.user_id == user_id).first()
            if not existing_rec:
                f_rec = FileRecord(
                    path=fpath,
                    file_name=fname,
                    extension=ext,
                    size=sz,
                    category=cat,
                    folder_path=fdir,
                    created_date=ctime,
                    modified_date=mtime,
                    user_id=user_id,
                    is_quarantined=False
                )
                db.add(f_rec)
                processed_records.append(f_rec)
            else:
                existing_rec.size = sz
                existing_rec.modified_date = mtime
                processed_records.append(existing_rec)

            # Update progress every 25 files or at end
            if idx % 25 == 0 or idx == total_files:
                db.flush()
                elapsed = max(0.1, (datetime.datetime.utcnow() - start_ts).total_seconds())
                fps = round(idx / elapsed, 1)
                rem_files = total_files - idx
                eta = int(rem_files / fps) if fps > 0 else 0

                scan.files_processed = idx
                scan.current_file = fname
                scan.total_size_bytes = total_size_acc
                scan.throughput_fps = fps
                scan.eta_seconds = eta
                db.commit()

                # Broadcast live scan update over WebSockets
                asyncio.run(ws_manager.broadcast_scan_progress({
                    "scan_id": scan_id,
                    "target_folder": target_folder,
                    "status": "scanning",
                    "files_processed": idx,
                    "total_files": total_files,
                    "progress_percentage": round((idx / total_files) * 100, 1) if total_files > 0 else 100.0,
                    "current_file": fname,
                    "throughput_fps": fps,
                    "eta_seconds": eta,
                    "total_size_formatted": format_bytes(total_size_acc)
                }))

        # Run size-first duplicate detection pipeline on processed files
        dups_count = duplicate_service.process_file_batch_for_duplicates(db, user_id, processed_records)

        affected_group_ids = {r.duplicate_group_id for r in processed_records if r.duplicate_group_id is not None}
        recoverable_bytes = 0
        if affected_group_ids:
            groups = db.query(DuplicateGroup).filter(DuplicateGroup.id.in_(affected_group_ids)).all()
            recoverable_bytes = sum(g.recoverable_size or 0 for g in groups)

        scan.status = "completed"
        scan.end_time = datetime.datetime.utcnow()
        scan.files_processed = total_files
        scan.duplicates_found = dups_count
        scan.recoverable_bytes = recoverable_bytes
        db.commit()

        asyncio.run(ws_manager.broadcast_notification(
            title="Scan Finished",
            message=f"Successfully scanned {total_files} files. Identified {dups_count} duplicate items.",
            level="success"
        ))

    except Exception as e:
        scan.status = "failed"
        scan.error_message = str(e)
        scan.end_time = datetime.datetime.utcnow()
        db.commit()
    finally:
        scan_states.pop(scan_id, None)
        db.close()


@router.post("/start", response_model=ScanStatusResponse)
def start_scan(
    req: ScanStartRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check if folder exists
    folder_path = os.path.abspath(req.folder_path)
    if not os.path.exists(folder_path):
        raise HTTPException(status_code=400, detail=f"Directory '{folder_path}' does not exist on host system.")

    scan = ScanJob(
        user_id=current_user.id,
        target_folder=folder_path,
        status="scanning",
        hash_algorithm=req.hash_algorithm,
        recursive=1 if req.recursive else 0,
        start_time=datetime.datetime.utcnow()
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    scan_states[scan.id] = "scanning"

    background_tasks.add_task(
        run_background_scan,
        scan.id,
        current_user.id,
        folder_path,
        req.recursive,
        req.exclude_extensions,
        req.ignore_hidden,
        req.min_file_size_bytes,
        req.hash_algorithm
    )

    return get_scan_status_dto(scan)

@router.post("/pause/{scan_id}")
def pause_scan(scan_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scan = db.query(ScanJob).filter(ScanJob.id == scan_id, ScanJob.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan job not found")
    scan_states[scan_id] = "paused"
    scan.status = "paused"
    db.commit()
    return {"message": "Scan paused", "scan_id": scan_id}

@router.post("/resume/{scan_id}")
def resume_scan(scan_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scan = db.query(ScanJob).filter(ScanJob.id == scan_id, ScanJob.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan job not found")
    scan_states[scan_id] = "scanning"
    scan.status = "scanning"
    db.commit()
    return {"message": "Scan resumed", "scan_id": scan_id}

@router.post("/stop/{scan_id}")
def stop_scan(scan_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scan = db.query(ScanJob).filter(ScanJob.id == scan_id, ScanJob.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan job not found")
    scan_states[scan_id] = "stopped"
    scan.status = "stopped"
    scan.end_time = datetime.datetime.utcnow()
    db.commit()
    return {"message": "Scan stopped", "scan_id": scan_id}

@router.get("/status", response_model=ScanStatusResponse)
def get_current_scan_status(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scan = db.query(ScanJob).filter(ScanJob.user_id == current_user.id).order_by(ScanJob.id.desc()).first()
    if not scan:
        return ScanStatusResponse(
            id=0,
            target_folder="No scans initiated",
            status="idle",
            start_time=None,
            end_time=None,
            files_processed=0,
            total_files=0,
            total_size_bytes=0,
            total_size_formatted="0 B",
            duplicates_found=0,
            recoverable_bytes=0,
            recoverable_bytes_formatted="0 B",
            current_file=None,
            throughput_fps=0.0,
            eta_seconds=0,
            progress_percentage=0.0,
            error_message=None
        )
    return get_scan_status_dto(scan)

@router.get("/history", response_model=List[ScanStatusResponse])
def get_scan_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    scans = db.query(ScanJob).filter(ScanJob.user_id == current_user.id).order_by(ScanJob.id.desc()).limit(20).all()
    return [get_scan_status_dto(s) for s in scans]

@router.get("/browse", response_model=List[FolderBrowseItem])
def browse_directories(path: Optional[str] = None):
    """Allows safe browsing of host folders for Scan Setup folder picker."""
    browse_path = path or os.path.expanduser("~")
    if not os.path.exists(browse_path):
        browse_path = os.getcwd()

    items = []
    try:
        for entry in os.scandir(browse_path):
            if entry.name.startswith("."):
                continue
            is_dir = entry.is_dir()
            sz = None if is_dir else entry.stat().st_size
            items.append(FolderBrowseItem(
                path=entry.path,
                name=entry.name,
                is_directory=is_dir,
                size=sz
            ))
    except (PermissionError, OSError):
        pass

    # Sort directories first, then alphabetically
    return sorted(items, key=lambda x: (not x.is_directory, x.name.lower()))

def get_scan_status_dto(scan: ScanJob) -> ScanStatusResponse:
    pct = 0.0
    if scan.total_files > 0:
        pct = round((scan.files_processed / scan.total_files) * 100, 1)
    elif scan.status == "completed":
        pct = 100.0

    return ScanStatusResponse(
        id=scan.id,
        target_folder=scan.target_folder,
        status=scan.status,
        start_time=scan.start_time,
        end_time=scan.end_time,
        files_processed=scan.files_processed,
        total_files=scan.total_files,
        total_size_bytes=scan.total_size_bytes,
        total_size_formatted=format_bytes(scan.total_size_bytes),
        duplicates_found=scan.duplicates_found,
        recoverable_bytes=scan.recoverable_bytes,
        recoverable_bytes_formatted=format_bytes(scan.recoverable_bytes),
        current_file=scan.current_file,
        throughput_fps=scan.throughput_fps or 0.0,
        eta_seconds=scan.eta_seconds or 0,
        progress_percentage=pct,
        error_message=scan.error_message
    )
