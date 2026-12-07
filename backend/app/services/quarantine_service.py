import os
import shutil
import datetime
import uuid
from typing import Optional, List
from sqlalchemy.orm import Session
from app.config import settings
from app.models.file import FileRecord
from app.models.quarantine import QuarantineItem
from app.models.duplicate_group import DuplicateGroup
from app.models.audit_log import AuditLog
from app.utils.formatting import format_bytes

class QuarantineService:
    def __init__(self):
        os.makedirs(settings.QUARANTINE_DIR, exist_ok=True)

    def quarantine_file(self, db: Session, user_id: int, file_id: int, reason: str = "") -> QuarantineItem:
        file_rec = db.query(FileRecord).filter(
            FileRecord.id == file_id,
            FileRecord.user_id == user_id
        ).first()

        if not file_rec:
            raise ValueError(f"File record {file_id} not found or unauthorized.")

        if file_rec.is_quarantined:
            raise ValueError("File is already in quarantine.")

        # Ensure user vault folder exists
        user_vault = os.path.join(settings.QUARANTINE_DIR, f"user_{user_id}")
        os.makedirs(user_vault, exist_ok=True)

        vault_filename = f"{uuid.uuid4().hex}_{file_rec.file_name}"
        quarantine_path = os.path.join(user_vault, vault_filename)

        # Safely move physical file if it exists on disk
        if os.path.exists(file_rec.path):
            try:
                shutil.move(file_rec.path, quarantine_path)
            except Exception as e:
                # If cannot move (e.g. mock or locked), copy or note
                try:
                    shutil.copy2(file_rec.path, quarantine_path)
                    os.remove(file_rec.path)
                except Exception:
                    pass

        # Update file record
        file_rec.is_quarantined = True
        
        # If in duplicate group, decrement duplicate count
        if file_rec.duplicate_group_id:
            group = db.query(DuplicateGroup).filter(DuplicateGroup.id == file_rec.duplicate_group_id).first()
            if group and group.duplicate_count > 1:
                group.duplicate_count -= 1
                group.recoverable_size = max(0, (group.duplicate_count - 1) * group.file_size)

        deadline = datetime.datetime.utcnow() + datetime.timedelta(days=settings.DEFAULT_RESTORE_WINDOW_DAYS)

        quarantine_item = QuarantineItem(
            file_id=file_rec.id,
            user_id=user_id,
            original_path=file_rec.path,
            quarantine_path=quarantine_path,
            file_name=file_rec.file_name,
            file_size=file_rec.size,
            hash=file_rec.hash,
            status="quarantined",
            quarantined_at=datetime.datetime.utcnow(),
            restore_deadline=deadline
        )
        db.add(quarantine_item)

        # Audit log
        audit = AuditLog(
            user_id=user_id,
            action="QUARANTINE_FILE",
            details=f"Quarantined {file_rec.file_name} ({format_bytes(file_rec.size)}). Reason: {reason or 'Candidate duplicate'}"
        )
        db.add(audit)
        db.commit()
        db.refresh(quarantine_item)
        return quarantine_item

    def restore_file(self, db: Session, user_id: int, quarantine_id: int) -> QuarantineItem:
        q_item = db.query(QuarantineItem).filter(
            QuarantineItem.id == quarantine_id,
            QuarantineItem.user_id == user_id
        ).first()

        if not q_item:
            raise ValueError(f"Quarantine record {quarantine_id} not found.")

        if q_item.status != "quarantined":
            raise ValueError(f"Item cannot be restored because current status is '{q_item.status}'.")

        # Move back to original path if quarantine file exists
        if os.path.exists(q_item.quarantine_path):
            parent_dir = os.path.dirname(q_item.original_path)
            os.makedirs(parent_dir, exist_ok=True)
            try:
                shutil.move(q_item.quarantine_path, q_item.original_path)
            except Exception:
                pass

        q_item.status = "restored"

        # Update file record
        if q_item.file_id:
            file_rec = db.query(FileRecord).filter(FileRecord.id == q_item.file_id).first()
            if file_rec:
                file_rec.is_quarantined = False
                if file_rec.duplicate_group_id:
                    group = db.query(DuplicateGroup).filter(DuplicateGroup.id == file_rec.duplicate_group_id).first()
                    if group:
                        group.duplicate_count += 1
                        group.recoverable_size = (group.duplicate_count - 1) * group.file_size

        audit = AuditLog(
            user_id=user_id,
            action="RESTORE_FILE",
            details=f"Restored {q_item.file_name} back to {q_item.original_path}"
        )
        db.add(audit)
        db.commit()
        db.refresh(q_item)
        return q_item

    def permanently_delete(self, db: Session, user_id: int, quarantine_id: int) -> bool:
        q_item = db.query(QuarantineItem).filter(
            QuarantineItem.id == quarantine_id,
            QuarantineItem.user_id == user_id
        ).first()

        if not q_item:
            raise ValueError(f"Quarantine record {quarantine_id} not found.")

        if q_item.status == "permanently_deleted":
            return True

        # Remove physical file from quarantine vault
        if os.path.exists(q_item.quarantine_path):
            try:
                os.remove(q_item.quarantine_path)
            except Exception:
                pass

        q_item.status = "permanently_deleted"

        audit = AuditLog(
            user_id=user_id,
            action="PERMANENT_DELETE",
            details=f"Permanently purged {q_item.file_name} ({format_bytes(q_item.file_size)}) from quarantine vault."
        )
        db.add(audit)
        db.commit()
        return True

    def list_quarantine_items(self, db: Session, user_id: int, status_filter: str = "quarantined") -> List[dict]:
        query = db.query(QuarantineItem).filter(QuarantineItem.user_id == user_id)
        if status_filter and status_filter != "all":
            query = query.filter(QuarantineItem.status == status_filter)

        items = query.order_by(QuarantineItem.quarantined_at.desc()).all()
        now = datetime.datetime.utcnow()

        result = []
        for it in items:
            days_left = max(0, (it.restore_deadline - now).days) if it.restore_deadline else 0
            result.append({
                "id": it.id,
                "file_id": it.file_id,
                "file_name": it.file_name,
                "original_path": it.original_path,
                "quarantine_path": it.quarantine_path,
                "file_size": it.file_size,
                "file_size_formatted": format_bytes(it.file_size),
                "hash": it.hash,
                "status": it.status,
                "quarantined_at": it.quarantined_at,
                "restore_deadline": it.restore_deadline,
                "days_left": days_left
            })
        return result

quarantine_service = QuarantineService()
