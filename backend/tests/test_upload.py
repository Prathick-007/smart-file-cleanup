from fastapi.testclient import TestClient
from app.main import app
from app.config import settings

client = TestClient(app)


def _get_auth_headers():
    res = client.post("/auth/login", json={
        "email": settings.DEFAULT_ADMIN_EMAIL,
        "password": settings.DEFAULT_ADMIN_PASSWORD
    })
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_upload_user_files_and_cross_batch_duplicate_detection_and_clear():
    headers = _get_auth_headers()

    # Ensure clean start
    clear_res = client.post("/storage/clear-data", headers=headers)
    assert clear_res.status_code == 200

    # Confirm 0 static files initially
    summary_empty = client.get("/dashboard/summary", headers=headers).json()
    assert summary_empty["overview"]["total_files_scanned"] == 0
    assert summary_empty["overview"]["duplicate_files_found"] == 0

    # Batch 1: Upload two distinct files
    payload_a = b"User uploaded unique document content A 2026" * 50
    payload_b = b"User uploaded unique image content B 2026" * 50
    res1 = client.post(
        "/upload/files",
        headers=headers,
        files=[
            ("files", ("report.pdf", payload_a, "application/pdf")),
            ("files", ("photo.png", payload_b, "image/png")),
        ],
    )
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["files_uploaded"] == 2
    assert body1["duplicates_identified"] == 0

    # Batch 2: Upload a duplicate of report.pdf under another name
    res2 = client.post(
        "/upload/files",
        headers=headers,
        files=[
            ("files", ("Folder/report_copy.pdf", payload_a, "application/pdf")),
        ],
    )
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["files_uploaded"] == 1
    assert body2["duplicates_identified"] == 1

    # Verify /duplicates lists the collision group
    dups = client.get("/duplicates", headers=headers).json()
    assert len(dups) == 1
    assert dups[0]["duplicate_count"] == 2
    assert dups[0]["recoverable_size"] == len(payload_a)

    # Clear workspace back to 0 files so no static/test files remain
    clear_res2 = client.post("/storage/clear-data", headers=headers)
    assert clear_res2.status_code == 200
    summary_after = client.get("/dashboard/summary", headers=headers).json()
    assert summary_after["overview"]["total_files_scanned"] == 0
