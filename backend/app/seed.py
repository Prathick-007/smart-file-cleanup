import os
import shutil
import datetime
from sqlalchemy.orm import Session
from app.config import settings
from app.models.user import User
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.models.scan import ScanJob
from app.models.quarantine import QuarantineItem
from app.models.audit_log import AuditLog
from app.services.auth_service import get_password_hash

def seed_database_defaults(db: Session, seed_sample_files: bool = False):
    """
    Initializes user accounts for authentication.
    Does NOT seed static/mock files by default so the workspace starts clean
    for the user's own uploaded and scanned files.
    """
    if db.query(User).count() > 0:
        return

    print("Provisioning authenticated tenant user accounts...")

    admin_user = User(
        name="Enterprise Admin",
        email="admin@smartcleanup.pro",
        password_hash=get_password_hash("AdminPass123!"),
        role="administrator",
        storage_limit_bytes=500 * 1024 * 1024 * 1024
    )
    manager_user = User(
        name="Sarah Connor (Storage Ops)",
        email="manager@smartcleanup.pro",
        password_hash=get_password_hash("ManagerPass123!"),
        role="manager",
        storage_limit_bytes=250 * 1024 * 1024 * 1024
    )
    regular_user = User(
        name="Alex Rivera",
        email="alex@smartcleanup.pro",
        password_hash=get_password_hash("UserPass123!"),
        role="user",
        storage_limit_bytes=100 * 1024 * 1024 * 1024
    )

    db.add_all([admin_user, manager_user, regular_user])
    db.commit()

    db.add(AuditLog(
        user_id=admin_user.id,
        user_email=admin_user.email,
        action="SYSTEM_INIT",
        details="Clean storage platform initialized. Ready for user file uploads."
    ))
    db.commit()
    print("User provisioning complete. No static files seeded.")

def clear_all_storage_data(db: Session) -> dict:
    """Purges all files, duplicate groups, scans, and quarantine items for a clean slate."""
    files_deleted = db.query(FileRecord).delete()
    dups_deleted = db.query(DuplicateGroup).delete()
    quarantine_deleted = db.query(QuarantineItem).delete()
    scans_deleted = db.query(ScanJob).delete()
    db.commit()

    # Clear disk upload directories if exist
    if os.path.exists(settings.UPLOAD_DIR):
        try:
            shutil.rmtree(settings.UPLOAD_DIR)
            os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        except Exception:
            pass

    if os.path.exists(settings.QUARANTINE_DIR):
        try:
            shutil.rmtree(settings.QUARANTINE_DIR)
            os.makedirs(settings.QUARANTINE_DIR, exist_ok=True)
        except Exception:
            pass

    return {
        "files_removed": files_deleted,
        "duplicate_groups_removed": dups_deleted,
        "quarantine_items_removed": quarantine_deleted,
        "scans_removed": scans_deleted,
        "message": "All static and demo files purged. Storage is clean."
    }
