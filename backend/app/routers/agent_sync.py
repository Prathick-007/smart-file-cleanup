import datetime
from typing import List, Optional
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.file import FileRecord
from app.models.audit_log import AuditLog
from app.services.auth_service import get_current_user
from app.services.duplicate_detector import duplicate_service
from app.services.websocket_manager import ws_manager
from app.utils.file_categorizer import categorize_file
from app.utils.formatting import format_bytes
import asyncio

router = APIRouter(prefix="/agent/sync", tags=["Desktop Agent Synchronization"])

class AgentFileItem(BaseModel):
    path: str
    file_name: str
    extension: str
    size: int
    hash: Optional[str] = None
    folder_path: str
    modified_date: Optional[datetime.datetime] = None
    created_date: Optional[datetime.datetime] = None

class AgentBatchSyncRequest(BaseModel):
    files: List[AgentFileItem]
    scan_id: Optional[int] = None

class AgentFileEvent(BaseModel):
    event_type: str # created, modified, deleted, moved
    path: str
    file_name: str
    size: Optional[int] = 0
    old_path: Optional[str] = None

@router.post("/batch")
def sync_batch_from_agent(
    req: AgentBatchSyncRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    processed = []
    for f in req.files:
        cat, _ = categorize_file(f.file_name)
        existing = db.query(FileRecord).filter(
            FileRecord.path == f.path,
            FileRecord.user_id == current_user.id
        ).first()

        if existing:
            existing.size = f.size
            existing.hash = f.hash
            existing.modified_date = f.modified_date or datetime.datetime.utcnow()
            processed.append(existing)
        else:
            rec = FileRecord(
                path=f.path,
                file_name=f.file_name,
                extension=f.extension,
                size=f.size,
                hash=f.hash,
                category=cat,
                folder_path=f.folder_path,
                created_date=f.created_date or datetime.datetime.utcnow(),
                modified_date=f.modified_date or datetime.datetime.utcnow(),
                user_id=current_user.id,
                is_quarantined=False
            )
            db.add(rec)
            processed.append(rec)

    db.flush()
    # Check for duplicates across this batch
    dups_found = duplicate_service.process_file_batch_for_duplicates(db, current_user.id, processed)
    db.commit()

    # Broadcast notification to dashboard
    asyncio.run(ws_manager.broadcast_scan_progress({
        "status": "synced",
        "files_processed": len(processed),
        "duplicates_found": dups_found,
        "message": f"Desktop agent synced {len(processed)} files."
    }))

    return {
        "status": "success",
        "synced_count": len(processed),
        "duplicates_identified": dups_found
    }

@router.post("/file-event")
def handle_live_file_event(
    ev: AgentFileEvent,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cat, _ = categorize_file(ev.file_name)
    now = datetime.datetime.utcnow()

    if ev.event_type == "deleted":
        rec = db.query(FileRecord).filter(FileRecord.path == ev.path, FileRecord.user_id == current_user.id).first()
        if rec:
            db.delete(rec)
            db.commit()
    elif ev.event_type == "moved" and ev.old_path:
        rec = db.query(FileRecord).filter(FileRecord.path == ev.old_path, FileRecord.user_id == current_user.id).first()
        if rec:
            rec.path = ev.path
            rec.file_name = ev.file_name
            rec.modified_date = now
            db.commit()
    elif ev.event_type in ["created", "modified"]:
        rec = db.query(FileRecord).filter(FileRecord.path == ev.path, FileRecord.user_id == current_user.id).first()
        if not rec:
            rec = FileRecord(
                path=ev.path,
                file_name=ev.file_name,
                extension=ev.file_name.rsplit(".", 1)[1].lower() if "." in ev.file_name else "",
                size=ev.size or 0,
                category=cat,
                folder_path=ev.path.rsplit("/", 1)[0] if "/" in ev.path else ev.path.rsplit("\\", 1)[0],
                created_date=now,
                modified_date=now,
                user_id=current_user.id
            )
            db.add(rec)
        else:
            rec.size = ev.size or rec.size
            rec.modified_date = now
        db.commit()

    # Broadcast to all live connected dashboard websockets
    asyncio.run(ws_manager.broadcast_file_event(ev.event_type, {
        "path": ev.path,
        "file_name": ev.file_name,
        "size_formatted": format_bytes(ev.size or 0),
        "timestamp": now.strftime("%H:%M:%S")
    }))

    return {"status": "ok", "event": ev.event_type}
