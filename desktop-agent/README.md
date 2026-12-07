# Smart File Cleanup Pro - Lightweight Desktop Agent

The Smart File Cleanup Desktop Agent is a high-performance, background service that runs on end-user workstations (Windows, macOS, Linux). It monitors local directories continuously, detects duplicate files using streaming SHA-256 hashes, and streams live telemetry to the centralized SaaS backend via REST APIs and WebSockets.

---

## Key Features

1. **Size-First Candidate Filtering:**
   - Discards files with unique file sizes immediately without incurring any hashing disk I/O.
   - Generates SHA-256 cryptographic hashes *only* for files matching identical byte sizes.

2. **Chunked Streaming Hashing:**
   - Reads files in 64 KB memory chunks.
   - Ensures memory footprint remains strictly `< 512 MB` even when scanning multi-gigabyte files.

3. **Real-Time Filesystem Monitoring:**
   - Powered by Python's `watchdog` framework.
   - Instantly intercepts file creations, modifications, deletions, and moves/renames.
   - Dispatches live events to the cloud dashboard without waiting for manual scans.

4. **Multi-Threaded Concurrency:**
   - Computes hashes using Python's `concurrent.futures.ThreadPoolExecutor` for blazing-fast scanning of large directory trees.

5. **Safe Local Quarantine Vault:**
   - Safely isolates candidate duplicates into a local vault (`~/.smart_cleanup_quarantine`) before permanent removal.

---

## Installation & Setup

### 1. Install Dependencies
```bash
cd desktop-agent
pip install -r requirements.txt
```

### 2. Run the Agent
```bash
# Monitor default Documents directory
python agent.py

# Monitor a custom directory with specific cloud backend
python agent.py --dir "C:\Projects" --backend "http://localhost:8000/api/v1" --email "alex@smartcleanup.pro" --password "UserPass123!"
```

### Command-Line Arguments

| Flag | Default | Description |
|---|---|---|
| `--dir` | User Documents | Local folder path to scan and monitor |
| `--backend` | `http://localhost:8000/api/v1` | URL of the FastAPI SaaS backend |
| `--email` | `admin@smartcleanup.pro` | Authenticated user email |
| `--password` | `AdminPass123!` | Authenticated user password |
| `--no-scan` | `False` | Skip initial scan and activate live watching only |
