import os
import shutil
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
    Optionally provisions an initial administrator account ONLY when
    DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD are provided via environment variables.
    No passwords are hardcoded and no static/mock files are ever seeded.
    The first user registered via /auth/register automatically receives the administrator role.
    """
    if db.query(User).count() > 0:
        return

    admin_email = settings.DEFAULT_ADMIN_EMAIL.strip().lower()
    admin_password = settings.DEFAULT_ADMIN_PASSWORD

    if not admin_email or not admin_password:
        print("No DEFAULT_ADMIN_EMAIL / DEFAULT_ADMIN_PASSWORD set. Register the first admin account via the UI.")
        return

    print(f"Provisioning initial administrator account: {admin_email}")
    admin_user = User(
        name=settings.DEFAULT_ADMIN_NAME or "Enterprise Admin",
        email=admin_email,
        password_hash=get_password_hash(admin_password),
        role="administrator",
        storage_limit_bytes=500 * 1024 * 1024 * 1024,
    )
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)

    db.add(AuditLog(
        user_id=admin_user.id,
        user_email=admin_user.email,
        action="SYSTEM_INIT",
        details="Clean storage platform initialized. Ready for user file uploads.",
    ))
    db.commit()
    print("Initial administrator provisioned. No static files seeded.")


def clear_all_storage_data(db: Session) -> dict:
    """Purges all files, duplicate groups, scans, and quarantine items for a clean slate."""
    files_deleted = db.query(FileRecord).delete()
    dups_deleted = db.query(DuplicateGroup).delete()
    quarantine_deleted = db.query(QuarantineItem).delete()
    scans_deleted = db.query(ScanJob).delete()
    db.commit()

    # Clear disk upload and quarantine directories if present
    for target_dir in (settings.UPLOAD_DIR, settings.QUARANTINE_DIR):
        if os.path.exists(target_dir):
            try:
                for entry in os.listdir(target_dir):
                    full_path = os.path.join(target_dir, entry)
                    if os.path.isdir(full_path):
                        shutil.rmtree(full_path)
                    else:
                        os.remove(full_path)
            except Exception:
                pass
        os.makedirs(target_dir, exist_ok=True)

    return {
        "files_removed": files_deleted,
        "duplicate_groups_removed": dups_deleted,
        "quarantine_items_removed": quarantine_deleted,
        "scans_removed": scans_deleted,
        "message": "All files purged. Storage is clean.",
    }
