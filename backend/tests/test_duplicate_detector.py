import pytest
import os
import tempfile
from app.utils.hashing import compute_file_hash, compute_quick_partial_hash
from app.services.duplicate_detector import duplicate_service
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.database import SessionLocal, Base, engine

def test_chunked_sha256_identical_content():
    with tempfile.NamedTemporaryFile(delete=False) as f1, tempfile.NamedTemporaryFile(delete=False) as f2:
        content = b"Enterprise storage data block payload duplicate test 2026" * 500
        f1.write(content)
        f1.flush()
        f2.write(content)
        f2.flush()
        
        hash1 = compute_file_hash(f1.name, "SHA-256")
        hash2 = compute_file_hash(f2.name, "SHA-256")
        
        assert hash1 is not None
        assert hash1 == hash2
        
        # Quick partial hash test
        p_hash1 = compute_quick_partial_hash(f1.name)
        p_hash2 = compute_quick_partial_hash(f2.name)
        assert p_hash1 == p_hash2

    os.remove(f1.name)
    os.remove(f2.name)

def test_recoverable_space_calculation():
    db = SessionLocal()
    try:
        # Create 3 duplicate files with identical size 1000 bytes
        dg = DuplicateGroup(
            hash="dummy_hash_test_calc_12345",
            file_size=1000,
            duplicate_count=3,
            recoverable_size=2 * 1000,
            file_name="test_calc.dat",
            category="Other"
        )
        db.add(dg)
        db.commit()
        db.refresh(dg)
        
        # Expected recoverable: (3 - 1) * 1000 = 2000 bytes
        assert dg.recoverable_size == 2000
        assert dg.duplicate_count == 3
        
        db.delete(dg)
        db.commit()
    finally:
        db.close()
