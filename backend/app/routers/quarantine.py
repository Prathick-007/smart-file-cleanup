from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.quarantine import (
    QuarantineRequest, BatchQuarantineRequest, RestoreRequest,
    BatchRestoreRequest, DeletePermanentlyRequest, BatchDeleteRequest,
    QuarantineItemResponse
)
from app.services.auth_service import get_current_user
from app.services.quarantine_service import quarantine_service
from app.services.websocket_manager import ws_manager
import asyncio

router = APIRouter(prefix="/quarantine", tags=["Quarantine Management"])

@router.post("/add")
def add_to_quarantine(
    req: QuarantineRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        item = quarantine_service.quarantine_file(
            db=db,
            user_id=current_user.id,
            file_id=req.file_id,
            reason=req.reason
        )
        asyncio.run(ws_manager.broadcast_notification(
            title="File Quarantined",
            message=f"{item.file_name} safely moved to quarantine vault.",
            level="warning"
        ))
        return {
            "message": "File quarantined successfully",
            "quarantine_id": item.id,
            "status": item.status,
            "restore_deadline": item.restore_deadline
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/batch-add")
def batch_add_to_quarantine(
    req: BatchQuarantineRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    success_count = 0
    errors = []
    for fid in req.file_ids:
        try:
            quarantine_service.quarantine_file(db, current_user.id, fid)
            success_count += 1
        except Exception as e:
            errors.append(f"File {fid}: {str(e)}")
            
    return {
        "message": f"Quarantined {success_count} files",
        "success_count": success_count,
        "errors": errors
    }

@router.post("/restore")
def restore_from_quarantine(
    req: RestoreRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        item = quarantine_service.restore_file(
            db=db,
            user_id=current_user.id,
            quarantine_id=req.quarantine_id
        )
        asyncio.run(ws_manager.broadcast_notification(
            title="File Restored",
            message=f"{item.file_name} restored back to original location.",
            level="success"
        ))
        return {
            "message": "File restored successfully",
            "quarantine_id": item.id,
            "status": item.status
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/delete/{quarantine_id}")
def delete_permanently(
    quarantine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        quarantine_service.permanently_delete(
            db=db,
            user_id=current_user.id,
            quarantine_id=quarantine_id
        )
        return {"message": "File permanently deleted from quarantine", "quarantine_id": quarantine_id}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/batch-delete")
def batch_delete_permanently(
    req: BatchDeleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    deleted_count = 0
    for qid in req.quarantine_ids:
        try:
            quarantine_service.permanently_delete(db, current_user.id, qid)
            deleted_count += 1
        except Exception:
            pass
    return {"message": f"Permanently deleted {deleted_count} files", "deleted_count": deleted_count}

@router.get("/list", response_model=List[QuarantineItemResponse])
def list_quarantine_vault(
    status_filter: str = Query("quarantined"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return quarantine_service.list_quarantine_items(
        db=db,
        user_id=current_user.id,
        status_filter=status_filter
    )
