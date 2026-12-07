import pytest
from app.database import engine, Base, SessionLocal
from app.seed import seed_database_defaults

@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """Ensure database schema is created and initial enterprise test records exist."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_defaults(db)
    finally:
        db.close()
    yield
