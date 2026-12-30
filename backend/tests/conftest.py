import os
import secrets
import tempfile
import pytest

# Configure isolated test environment BEFORE importing app modules
_TEST_DB_FILE = os.path.join(tempfile.gettempdir(), "smart_cleanup_pytest.db")
if os.path.exists(_TEST_DB_FILE):
    try:
        os.remove(_TEST_DB_FILE)
    except OSError:
        pass

os.environ["ENVIRONMENT"] = "test"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_FILE.replace(os.sep, '/')}"
os.environ["SECRET_KEY"] = secrets.token_urlsafe(48)
os.environ["DEFAULT_ADMIN_EMAIL"] = "pytest-admin@example.com"
os.environ["DEFAULT_ADMIN_PASSWORD"] = secrets.token_urlsafe(24)
os.environ["UPLOAD_DIR"] = os.path.join(tempfile.gettempdir(), "smart_cleanup_pytest_uploads")
os.environ["QUARANTINE_DIR"] = os.path.join(tempfile.gettempdir(), "smart_cleanup_pytest_quarantine")

from app.database import engine, Base, SessionLocal
from app.seed import seed_database_defaults


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Ensure isolated test database schema is created and seeded with a temporary admin."""
    os.makedirs(os.environ["UPLOAD_DIR"], exist_ok=True)
    os.makedirs(os.environ["QUARANTINE_DIR"], exist_ok=True)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_defaults(db)
    finally:
        db.close()
    yield
    engine.dispose()
    if os.path.exists(_TEST_DB_FILE):
        try:
            os.remove(_TEST_DB_FILE)
        except OSError:
            pass
