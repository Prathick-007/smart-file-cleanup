# Smart File Cleanup & Duplicate Detector Pro

An enterprise-grade, production-ready, cloud-connected SaaS platform with a lightweight workstation desktop agent, designed to solve storage bloat, eliminate duplicate files using SHA-256 cryptographic hashes, provide deep storage analytics, and guarantee safe, reversible file recovery.

---

## 🌟 Key Capabilities & Features

### 1. Hybrid Edge-Cloud Architecture
- **React 18 + TypeScript + Tailwind CSS** enterprise dashboard.
- **FastAPI Python Backend** with asynchronous background workers and WebSockets.
- **Lightweight Desktop Agent** powered by Python `watchdog`, streaming chunked hashing, and multi-threaded workers.
- **PostgreSQL / SQLite Database** with automatic migrations and seeded datasets.

### 2. High-Performance Duplicate Detection
- **Size-First Grouping Optimization:** Eliminates files with unique byte sizes from hashing disk I/O.
- **Chunked SHA-256 Hashing:** Streams 64 KB memory chunks maintaining `< 512 MB` RAM footprint even when scanning multi-gigabyte files.
- **Near-Duplicate & Similar Detection:** Fuzzy matching based on size variance (&lt; 2%) and naming tags (`(1)`, `copy`, `_v2`).
- **Mathematically Verified:** Zero false-positive duplicate grouping with accurate recoverable space calculation.

### 3. Safe 3-Stage Quarantine & Zero-Immediate-Deletion Policy
```
File ➔ Move To Quarantine ➔ 30-Day Safe Restore Window ➔ Permanent Delete
```
- Full filesystem path and metadata preserved for 100% reversible file restoration.
- Auto-expiring countdown timers and immutable audit logs.

### 4. Real-Time Workstation Monitoring
- Desktop agent uses OS file system hooks to detect file creations, modifications, deletions, and renames.
- Dispatches live telemetry instantly to the web dashboard over persistent WebSockets.

### 5. Multi-User Role-Based Access Control (RBAC)
- **User:** Workstation scanning, duplicate inspection, personal quarantine vault.
- **Manager:** Organization-wide consumption analytics, duplicate trends, user quota tracking.
- **Administrator:** Full governance, user provisioning, permanent file destruction, retention rule configuration.

---

## 🖥️ Enterprise Dashboard Layout

### Left Sidebar (12 Workflow Modules)
1. **Scan Setup:** Directory picker, recursive toggle, extension exclusions, min file size, hash algorithm, start/pause/resume/stop, live throughput & ETA.
2. **Analysis Dashboard:** 8 overview cards and 5 interactive charts.
3. **Duplicate Files:** Duplicate clusters table, hash inspection, original vs duplicate designation, quarantine triggers.
4. **Similar Files:** Near-duplicate inspection with similarity percentage.
5. **File Categories:** Filter across 7 dimensions (Type, Extension, Size, Created, Modified, Owner, Folder).
6. **Largest Files:** Top 50 space-consuming files with quick quarantine actions.
7. **Largest Folders:** TreeSize / WinDirStat style visual proportion bars and empty folders.
8. **Storage Reports:** Executive summaries and exports to CSV, Excel (`.xlsx`), and PDF.
9. **Quarantine Center:** Isolated vault with 30-day countdown timers, safe restore, and permanent purge.
10. **Recovery Center:** Immutable audit trail of restored files and safety guarantees.
11. **User Management:** Admin RBAC tenant user provisioning and role assignment.
12. **Settings:** Storage paths, retention window, default hashing engine, and pairing tokens.

### Charts & Visualizations
1. **Sunburst Storage Breakdown Chart:** Interactive hierarchical drilldown: Storage ➔ Categories ➔ File Extensions.
2. **File Size Distribution Chart:** 5 standard buckets (0-1MB, 1-10MB, 10-100MB, 100MB-1GB, 1GB+).
3. **Storage Usage by Category Pie Chart:** Documents, Images, Videos, Audio, Archives, Other.
4. **Duplicate Space Analysis Gauge:** Duplicate waste vs original storage with recovery percentage.
5. **Activity Timeline:** 7-day trajectory of created, modified, and deleted files.

---

## 🚀 Quick Start Guide

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Launch Backend API & Database
```bash
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Documentation (Swagger): `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`
- The database is automatically migrated and seeded with initial demo users and duplicate clusters.

### 2. Launch React Web Dashboard
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:5173` in your browser.
- Use the **1-Click Persona Sign-In** pills on the login page:
  - **Admin:** `admin@smartcleanup.pro` / `AdminPass123!`
  - **Manager:** `manager@smartcleanup.pro` / `ManagerPass123!`
  - **User:** `alex@smartcleanup.pro` / `UserPass123!`

### 3. Run the Desktop Client Agent
```bash
cd desktop-agent
python -m pip install -r requirements.txt
python agent.py --dir "C:\Users\DELL\Documents"
```

---

## 🧪 Automated Test Suite

Run the full automated test suite covering unit tests, API tests, quarantine workflow tests, performance benchmarks, and WebSockets:

```bash
cd backend
python -m pytest tests -v
```

**Results:**
```
tests/test_api_routes.py .....           [PASSED]
tests/test_auth.py ..                    [PASSED]
tests/test_duplicate_detector.py ..      [PASSED]
tests/test_performance.py .              [PASSED]
tests/test_quarantine.py .               [PASSED]
tests/test_storage_analyzer.py ...       [PASSED]
tests/test_websocket.py .                [PASSED]
======================= 15 passed in 7.56s =======================
```

---

## 🐳 Docker Production Deployment

Run the complete multi-container stack (PostgreSQL 16, FastAPI Backend, React Frontend, and Nginx reverse proxy):

```bash
docker compose up -d --build
```
Access the application at `http://localhost`.

---

## 📚 Documentation Index

- [Architecture Diagram & Design](docs/ARCHITECTURE.md)
- [REST & WebSocket API Reference](docs/API_DOCS.md)
- [Database Schema & ER Diagrams](docs/DB_SCHEMA.md)
- [User Guide](docs/USER_GUIDE.md)
- [Administrator & RBAC Guide](docs/ADMIN_GUIDE.md)
- [Demo Walkthrough Script](docs/DEMO_SCRIPT.md)
- [Cloud Deployment Guide (AWS, Azure, Render, Railway)](deployment/deploy-guide.md)
