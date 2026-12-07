import os
import uuid
import datetime
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.models.scan import ScanJob
from app.models.audit_log import AuditLog
from app.services.auth_service import get_current_user
from app.services.duplicate_detector import duplicate_service
from app.services.websocket_manager import ws_manager
from app.seed import clear_all_storage_data
from app.utils.formatting import format_bytes
from app.utils.file_categorizer import categorize_file
from app.utils.hashing import compute_file_hash

router = APIRouter(tags=["File Upload & Clean Storage"])


def _safe_relative_parts(raw_filename: str) -> tuple[str, str]:
    """
    Sanitizes an uploaded filename (which may include a browser webkitRelativePath
    like 'Folder/Sub/doc.pdf') and returns (safe_rel_dir, safe_basename).
    """
    normalized = (raw_filename or "uploaded_file").replace("\\", "/").lstrip("/")
    parts = [p for p in normalized.split("/") if p and p not in (".", "..")]
    if not parts:
        return "", "uploaded_file"
    basename = parts[-1]
    rel_dir = os.path.join(*parts[:-1]) if len(parts) > 1 else ""
    return rel_dir, basename


@router.post("/upload/files")
async def upload_user_files(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Directly uploads real user files (or folders via relative paths),
    computes streaming SHA-256 hashes, detects duplicate collisions in real-time
    across all uploaded/scanned files, and indexes metadata.
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    user_upload_base = os.path.join(settings.UPLOAD_DIR, f"user_{current_user.id}")
    os.makedirs(user_upload_base, exist_ok=True)

    batch_id = uuid.uuid4().hex[:8]
    batch_folder = os.path.join(user_upload_base, f"batch_{batch_id}")
    os.makedirs(batch_folder, exist_ok=True)

    processed_records: List[FileRecord] = []
    total_bytes = 0
    start_ts = datetime.datetime.utcnow()

    for idx, uploaded_file in enumerate(files):
        rel_dir, safe_name = _safe_relative_parts(uploaded_file.filename)
        if rel_dir:
            file_dest_dir = os.path.join(batch_folder, rel_dir)
        else:
            file_dest_dir = batch_folder

        os.makedirs(file_dest_dir, exist_ok=True)
        dest_path = os.path.join(file_dest_dir, safe_name)

        # Avoid overwriting if two identical filenames are uploaded in the same flat batch
        if os.path.exists(dest_path):
            file_dest_dir = os.path.join(file_dest_dir, f"copy_{idx + 1}")
            os.makedirs(file_dest_dir, exist_ok=True)
            dest_path = os.path.join(file_dest_dir, safe_name)

        # Stream save to disk in 64KB chunks
        with open(dest_path, "wb") as buffer:
            while chunk := await uploaded_file.read(64 * 1024):
                buffer.write(chunk)

        file_size = os.path.getsize(dest_path)
        total_bytes += file_size
        cat, _ = categorize_file(safe_name)
        ext = safe_name.rsplit(".", 1)[1].lower() if "." in safe_name else ""
        sha256 = compute_file_hash(dest_path, "SHA-256")
        now = datetime.datetime.utcnow()

        rec = FileRecord(
            path=dest_path.replace("\\", "/"),
            file_name=safe_name,
            extension=ext,
            size=file_size,
            hash=sha256,
            category=cat,
            folder_path=file_dest_dir.replace("\\", "/"),
            created_date=now,
            modified_date=now,
            user_id=current_user.id,
            is_quarantined=False
        )
        db.add(rec)
        processed_records.append(rec)

    db.flush()

    # Run size-first duplicate detection across this batch + existing user files
    duplicates_found = duplicate_service.process_file_batch_for_duplicates(db, current_user.id, processed_records)

    # Calculate recoverable bytes from affected duplicate groups
    affected_group_ids = {r.duplicate_group_id for r in processed_records if r.duplicate_group_id is not None}
    recoverable_bytes = 0
    if affected_group_ids:
        groups = db.query(DuplicateGroup).filter(DuplicateGroup.id.in_(affected_group_ids)).all()
        recoverable_bytes = sum(g.recoverable_size or 0 for g in groups)

    end_ts = datetime.datetime.utcnow()
    elapsed = max(0.1, (end_ts - start_ts).total_seconds())

    scan_job = ScanJob(
        user_id=current_user.id,
        target_folder=batch_folder.replace("\\", "/"),
        status="completed",
        start_time=start_ts,
        end_time=end_ts,
        files_processed=len(processed_records),
        total_files=len(processed_records),
        total_size_bytes=total_bytes,
        duplicates_found=duplicates_found,
        recoverable_bytes=recoverable_bytes,
        current_file=processed_records[-1].file_name if processed_records else None,
        throughput_fps=round(len(processed_records) / elapsed, 1),
        eta_seconds=0
    )
    db.add(scan_job)

    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        action="USER_FILES_UPLOADED",
        details=f"Uploaded {len(processed_records)} files ({format_bytes(total_bytes)}). Duplicates identified: {duplicates_found}."
    ))
    db.commit()

    await ws_manager.broadcast_notification(
        title="Files Uploaded & Analyzed",
        message=f"Uploaded {len(processed_records)} files ({format_bytes(total_bytes)}). Found {duplicates_found} duplicate copies.",
        level="success"
    )

    await ws_manager.broadcast_scan_progress({
        "scan_id": scan_job.id,
        "status": "completed",
        "files_processed": len(processed_records),
        "total_files": len(processed_records),
        "progress_percentage": 100.0,
        "total_size_bytes": total_bytes,
        "total_size_formatted": format_bytes(total_bytes),
        "duplicates_found": duplicates_found,
        "recoverable_bytes": recoverable_bytes,
        "recoverable_bytes_formatted": format_bytes(recoverable_bytes),
        "message": f"Successfully analyzed {len(processed_records)} uploaded files."
    })

    return {
        "status": "success",
        "files_uploaded": len(processed_records),
        "total_size_bytes": total_bytes,
        "total_size_formatted": format_bytes(total_bytes),
        "duplicates_identified": duplicates_found,
        "recoverable_bytes": recoverable_bytes,
        "recoverable_bytes_formatted": format_bytes(recoverable_bytes),
        "uploaded_files": [{
            "id": r.id,
            "file_name": r.file_name,
            "size": r.size,
            "size_formatted": format_bytes(r.size),
            "category": r.category,
            "hash": r.hash,
            "duplicate_group_id": r.duplicate_group_id
        } for r in processed_records]
    }


@router.post("/storage/clear-data")
@router.delete("/storage/clear-data")
async def clear_all_storage(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Clears all files, duplicate groups, scans, and quarantine items,
    leaving a completely clean workspace with zero static files.
    """
    res = clear_all_storage_data(db)

    db.add(AuditLog(
        user_id=current_user.id,
        user_email=current_user.email,
        action="STORAGE_CLEARED",
        details="User purged all storage records for a clean workspace."
    ))
    db.commit()

    await ws_manager.broadcast_notification(
        title="Workspace Cleaned",
        message="All files have been purged. Ready for fresh uploads.",
        level="info"
    )

    return res
