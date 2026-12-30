import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.config import settings

client = TestClient(app)

def test_root_redirects_to_frontend():
    res = client.get("/", follow_redirects=False)
    assert res.status_code == 302
    assert res.headers["location"] == "https://smart-file-cleanup.vercel.app/"


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"
    assert body["storage_ready"] is True

def test_auth_login_and_me():
    # Login as default seeded admin
    login_res = client.post("/auth/login", json={
        "email": settings.DEFAULT_ADMIN_EMAIL,
        "password": settings.DEFAULT_ADMIN_PASSWORD
    })
    assert login_res.status_code == 200
    data = login_res.json()
    assert "access_token" in data
    token = data["access_token"]

    # Access protected /auth/me
    headers = {"Authorization": f"Bearer {token}"}
    me_res = client.get("/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == settings.DEFAULT_ADMIN_EMAIL

def test_dashboard_summary_api():
    login_res = client.post("/auth/login", json={
        "email": settings.DEFAULT_ADMIN_EMAIL,
        "password": settings.DEFAULT_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/dashboard/summary", headers=headers)
    assert res.status_code == 200
    body = res.json()
    assert "overview" in body
    assert "sunburst" in body
    assert "duplicate_analysis" in body
    assert "categories" in body
    assert "size_distribution" in body

def test_duplicates_api():
    login_res = client.post("/auth/login", json={
        "email": settings.DEFAULT_ADMIN_EMAIL,
        "password": settings.DEFAULT_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/duplicates", headers=headers)
    assert res.status_code == 200
    assert isinstance(res.json(), list)

def test_largest_files_and_folders():
    login_res = client.post("/auth/login", json={
        "email": settings.DEFAULT_ADMIN_EMAIL,
        "password": settings.DEFAULT_ADMIN_PASSWORD
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res_files = client.get("/largest-files", headers=headers)
    assert res_files.status_code == 200
    assert isinstance(res_files.json(), list)

    res_folders = client.get("/largest-folders", headers=headers)
    assert res_folders.status_code == 200
    assert isinstance(res_folders.json(), list)
