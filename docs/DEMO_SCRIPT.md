# Demo & Evaluation Walkthrough Script

Follow this step-by-step evaluation guide to test all key workflows and architectural features of **Smart File Cleanup Pro**.

---

## Step 1: Launch Backend & Frontend

### Terminal 1 - Launch FastAPI Cloud Backend
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
- Verify health check: Open `http://localhost:8000/health` (Returns `{"status": "healthy"}`).
- Auto-seeded with:
  - 3 User accounts (`admin`, `manager`, `alex`)
  - 5 Realistic duplicate groups (Videos, Excel, Archives, Images, PDFs)
  - Pre-computed storage analytics

### Terminal 2 - Launch React Web Dashboard
```bash
cd frontend
npm run dev
```
- Open `http://localhost:5173` in your browser.

---

## Step 2: Test 1-Click Role-Based Authentication

1. The login screen shows **Quick 1-Click Persona Sign-In** pills.
2. Click **Admin** ➔ Instantly authenticated as Enterprise Admin.
3. Open the top-right profile dropdown:
   - Notice the role switcher allowing instant persona changes between **Admin**, **Manager**, and **User**.
   - Notice that **11. User Management** is visible only for Admin and Manager roles.

---

## Step 3: Inspect 8 Overview Cards & 5 Visual Charts

1. Navigate to **2. Analysis Dashboard**:
2. Review the **8 Dashboard Overview Cards**:
   - Total Files Scanned (12,480)
   - Duplicate Files Found (18 files)
   - Recoverable Storage (9.82 GB)
   - Largest Folder (Media - 14.2 GB)
   - Empty Folders (14 directories)
   - Active Users (3 users)
   - Scan Duration (4m 12s)
   - Detection Accuracy (99.94%)
3. Review the **5 Interactive Visualizations**:
   - **Sunburst Storage Breakdown Chart:** Total storage displayed in the center with radial categories; click any category to drill down into file extensions.
   - **File Size Distribution Chart:** 5 standard buckets (0-1MB, 1-10MB, 10-100MB, 100MB-1GB, 1GB+).
   - **Storage Usage by Category Pie Chart:** Documents, Images, Videos, Audio, Archives, Other.
   - **Duplicate Space Analysis Gauge:** Duplicate waste vs original storage with 20.3% recovery ratio.
   - **Activity Timeline:** 7-day trajectory of created, modified, and deleted files.

---

## Step 4: Test Size-First Cryptographic Duplicate Detection

1. Click **3. Duplicate Files** in the sidebar.
2. Click on the first cluster (`Product_Launch_4K_Final.mp4`):
   - Notice the exact SHA-256 hash displayed.
   - Notice the **Primary Original** (oldest created file) is protected with a green badge.
   - Notice the other copies are marked as duplicate candidates.
3. Click **Move To Quarantine** on one of the duplicate copies:
   - File is immediately isolated with confirmation banner and live toast.
   - Recoverable space is recalculated.

---

## Step 5: Test Safe 3-Stage Quarantine & Restore Protocol

1. Navigate to **9. Quarantine Center**:
2. Notice the quarantined file is displayed with:
   - Original path metadata
   - Quarantined timestamp
   - **30-day restore guarantee countdown**
3. Click **Restore**:
   - File is restored back to its original location.
   - Check **10. Recovery Center** to see the verified restoration audit log.

---

## Step 6: Test Folder Hierarchy & WinDirStat Mode

1. Navigate to **7. Largest Folders**:
2. Notice the TreeSize / WinDirStat style visual proportion bars.
3. Toggle between **Largest Folders** and **Empty Folders**.

---

## Step 7: Test Executive Export Reports

1. Navigate to **8. Storage Reports**:
2. Click **Export CSV** ➔ Downloads `smart_cleanup_duplicates_report.csv`.
3. Click **Export Excel** ➔ Downloads `smart_cleanup_duplicates_report.xlsx`.
4. Click **Export PDF Report** ➔ Downloads formatted PDF storage audit report.

---

## Step 8: Test Desktop Agent Continuous File Monitoring

1. In a new terminal:
```bash
cd desktop-agent
python agent.py --dir "C:\Users\DELL\Documents"
```
2. The agent authenticates, performs size-first duplicate detection, and starts Watchdog.
3. Create, rename, or delete a file in that directory ➔ Watch the web dashboard update via WebSockets in real time!
