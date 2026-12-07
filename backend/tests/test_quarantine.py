import pytest
import os
import tempfile
from app.database import SessionLocal
from app.models.user import User
from app.models.file import FileRecord
from app.models.quarantine import QuarantineItem
from app.services.quarantine_service import quarantine_service

def test_quarantine_and_restore_workflow():
    db = SessionLocal()
    # Create temp user and file
    user = db.query(User).first()
    assert user is not None

    with tempfile.NamedTemporaryFile(delete=False, suffix=".docx") as temp_file:
        temp_file.write(b"Safe quarantine test content")
        temp_file.flush()
        file_path = temp_file.name

    file_rec = FileRecord(
        path=file_path,
        file_name=os.path.basename(file_path),
        extension="docx",
        size=1024,
        category="Documents",
        folder_path=os.path.dirname(file_path),
        user_id=user.id,
        is_quarantined=False
    )
    db.add(file_rec)
    db.commit()
    db.refresh(file_rec)

    # 1. Quarantine file
    q_item = quarantine_service.quarantine_file(db, user.id, file_rec.id, "Test Isolation")
    assert q_item.status == "quarantined"
    assert file_rec.is_quarantined is True

    # 2. Restore file
    restored = quarantine_service.restore_file(db, user.id, q_item.id)
    assert restored.status == "restored"
    assert file_rec.is_quarantined is False

    # 3. Clean up
    quarantine_service.permanently_delete(db, user.id, q_item.id)
    db.delete(file_rec)
    db.commit()
    db.close()
    if os.path.exists(file_path):
        os.remove(file_path)
