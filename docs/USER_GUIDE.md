# User Guide - Smart File Cleanup & Duplicate Detector

Welcome to **Smart File Cleanup Pro**! This guide helps you navigate your storage, find duplicates, and safely reclaim disk space.

---

## 1. Getting Started & Logging In

1. Open your browser and navigate to the application dashboard (`http://localhost:5173` or your production domain).
2. For instant testing, click one of the **Quick 1-Click Persona Sign-In** pills:
   - **Admin** (`admin@smartcleanup.pro`)
   - **Manager** (`manager@smartcleanup.pro`)
   - **User** (`alex@smartcleanup.pro`)
3. Or register your own account using your corporate email.

---

## 2. Running a Directory Scan

1. Click **1. Scan Setup** in the left sidebar.
2. Enter or browse for the folder you want to inspect (e.g. `C:/Users/Documents` or `/var/data`).
3. Set your preferences:
   - **Recursive Subfolders:** Enabled by default to scan all sub-directories.
   - **Ignore Hidden Files:** Exclude system files like `.git` or `.DS_Store`.
   - **Exclude Extensions:** Ignore temporary files (`tmp, log, bak`).
   - **Hash Algorithm:** Keep `SHA-256` for certified precision.
4. Click **Start Directory Scan**.
5. Watch the live **Telemetry Gauge**:
   - Live completion percentage
   - Current file being analyzed
   - Real-time throughput (files per second)
   - ETA countdown

---

## 3. Reviewing Duplicate Files

1. Go to **3. Duplicate Files**.
2. Files are automatically grouped by SHA-256 hash.
3. Click on any duplicate cluster to see all physical copies:
   - The oldest copy is marked with a green badge: **Primary Original**.
   - Other copies are tagged **Duplicate #1, #2...**
4. For any redundant duplicate, click **Move To Quarantine**.

---

## 4. Using the Quarantine Center (Safe Deletion)

1. Navigate to **9. Quarantine Center**.
2. All files moved to quarantine are safely isolated into an encrypted vault directory.
3. **Restore Guarantee:** Every quarantined file has a **30-day restore guarantee countdown**.
4. To undo an action, simply click **Restore** ➔ The file is returned immediately to its original folder!
5. To permanently destroy the file and free space permanently, click **Delete**.

---

## 5. Exploring Storage Hot-Spots

- **5. File Categories:** Filter your files by file extension, size, owner, or date.
- **6. Largest Files:** Identify top files consuming multiple gigabytes.
- **7. Largest Folders:** View directory size weights in TreeSize / WinDirStat format.
