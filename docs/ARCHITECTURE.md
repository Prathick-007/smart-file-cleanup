# System Architecture - Smart File Cleanup & Duplicate Detector

## 1. High-Level Architecture Overview

Smart File Cleanup & Duplicate Detector operates on a **hybrid edge-cloud SaaS architecture** engineered to handle large enterprise storage volumes (100,000+ files) with minimal memory footprint (< 512 MB).

```mermaid
flowchart TD
    subgraph Client Workstations
        FS[Local File System] --> WA[Watchdog Real-Time Monitor]
        FS --> SC[Local Chunked Scanner]
        SC --> SH[Size-First Hashing Engine]
        SH --> AG[Desktop Agent Service]
        WA --> AG
        AG --> QL[Local Quarantine Vault]
    end

    subgraph Cloud SaaS Platform
        AG -->|REST Batch Sync & Live Events| API[FastAPI Cloud Backend]
        API --> DB[(PostgreSQL / SQLite Database)]
        API --> WS[WebSocket Real-Time Manager]
        API --> QS[Cloud Quarantine Service]
        API --> SA[Storage Analyzer Service]
        API --> RG[CSV / Excel / PDF Report Generator]
    end

    subgraph Web Presentation Tier
        WS -->|Live Telemetry & File Events| UI[React Dashboard SPA]
        API -->|REST Endpoints / JWT RBAC| UI
    end
```

---

## 2. Key Architecture Principles

### 2.1 Size-First Duplicate Detection Strategy
Computing cryptographic hashes on thousands of files causes massive disk I/O and CPU bottlenecking.
Smart File Cleanup employs a two-tier verification pipeline:
1. **Size Binning:** Files are indexed by exact byte size. Any size with a count of 1 is instantly eliminated from hashing.
2. **Targeted Streaming Hashing:** SHA-256 hashes are computed *only* on size collisions using chunked 64 KB buffers.
3. **Collision Precision:** Matches with identical SHA-256 signatures are grouped into `DuplicateGroup` with mathematical certainty (> 99.9999% precision).

### 2.2 Three-Stage Safe Quarantine Protocol
To eliminate accidental deletion risks:
- Files are **never permanently deleted directly**.
- **Stage 1 (Isolate):** The file is relocated to an encrypted/isolated `.quarantine_vault` directory with full path metadata preserved.
- **Stage 2 (Retention):** A 30-day restore guarantee countdown is started.
- **Stage 3 (Reversal or Purge):** At any time, authorized users can click **Restore** to return the file to its original directory, or an administrator can permanently purge the file.

### 2.3 Hybrid Desktop Agent & Real-Time Sync
The Python desktop client uses `watchdog` to listen to OS filesystem notifications (`on_created`, `on_modified`, `on_deleted`, `on_moved`). It immediately notifies the cloud backend via `POST /api/v1/agent/sync/file-event`, which immediately broadcasts the event to the React Dashboard over WebSockets without requiring a page reload.

---

## 3. Security & Access Control (RBAC)

| Role | Permissions |
|---|---|
| **User** | Scan personal folders, review duplicates, move to quarantine, request restore. |
| **Manager** | View team storage reports, review duplicate trends, inspect quota usage across users. |
| **Administrator** | Organization-wide audits, permanent delete execution, user role provisioning, system settings. |
