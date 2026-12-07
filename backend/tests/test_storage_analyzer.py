import pytest
from app.database import SessionLocal
from app.services.storage_analyzer import storage_service
from app.utils.formatting import format_bytes, format_duration
from app.utils.file_categorizer import categorize_file

def test_byte_and_duration_formatters():
    assert format_bytes(0) == "0 B"
    assert format_bytes(1024) == "1.00 KB"
    assert format_bytes(1048576) == "1.00 MB"
    assert format_bytes(1073741824) == "1.00 GB"

    assert format_duration(45) == "45s"
    assert format_duration(125) == "2m 5s"
    assert format_duration(3665) == "1h 1m 5s"

def test_file_categorizer():
    cat1, _ = categorize_file("report.pdf")
    assert cat1 == "Documents"
    cat2, _ = categorize_file("promo.mp4")
    assert cat2 == "Videos"
    cat3, _ = categorize_file("photo.png")
    assert cat3 == "Images"
    cat4, _ = categorize_file("archive.tar.gz")
    assert cat4 == "Archives"

def test_storage_analyzer_analytics():
    db = SessionLocal()
    try:
        overview = storage_service.get_overview_stats(db)
        assert "total_files_scanned" in overview
        assert "recoverable_storage_formatted" in overview
        assert "detection_accuracy" in overview

        sunburst = storage_service.get_sunburst_data(db)
        assert sunburst["name"] == "Storage"
        assert isinstance(sunburst["children"], list)

        dist = storage_service.get_size_distribution(db)
        assert len(dist) == 5 # 5 standard buckets
    finally:
        db.close()
