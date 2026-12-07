# Database Schema Documentation

Smart File Cleanup & Duplicate Detector supports **PostgreSQL 16+** in production and **SQLite** in development environments.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ FILES : owns
    USERS ||--o{ SCANS : runs
    USERS ||--o{ QUARANTINE : isolates
    USERS ||--o{ AUDIT_LOGS : generates
    DUPLICATE_GROUPS ||--o{ FILES : groups
    FILES ||--o| QUARANTINE : references

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        bigint storage_limit_bytes
        boolean is_active
        datetime created_at
    }

    FILES {
        int id PK
        string path
        string file_name
        string extension
        bigint size
        string hash
        string category
        string folder_path
        datetime created_date
        datetime modified_date
        boolean is_quarantined
        int user_id FK
        int duplicate_group_id FK
    }

    DUPLICATE_GROUPS {
        int id PK
        string hash UK
        bigint file_size
        int duplicate_count
        bigint recoverable_size
        string file_name
        string extension
        string category
        datetime created_at
        datetime updated_at
    }

    SCANS {
        int id PK
        int user_id FK
        string target_folder
        string status
        datetime start_time
        datetime end_time
        int files_processed
        int total_files
        bigint total_size_bytes
        int duplicates_found
        bigint recoverable_bytes
        string current_file
        float throughput_fps
        int eta_seconds
        string hash_algorithm
    }

    QUARANTINE {
        int id PK
        int file_id FK
        int user_id FK
        string original_path
        string quarantine_path
        string file_name
        bigint file_size
        string hash
        string status
        datetime quarantined_at
        datetime restore_deadline
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        string user_email
        string action
        text details
        datetime timestamp
        string client_ip
    }
```

---

## 2. Table Specifications & Indexing

### 1. `users` Table
- `id`: Primary key (Integer autoincrement)
- `email`: Indexed, Unique VARCHAR(255)
- `password_hash`: Bcrypt hashed string
- `role`: Role tier (`user`, `manager`, `administrator`)
- `storage_limit_bytes`: BigInteger default 100 GB

### 2. `files` Table
- Indexes on:
  - `path`: Fast filesystem path lookups
  - `size`: Critical for Stage 1 size-first grouping
  - `hash`: Fast duplicate index search
  - `category`: Fast category filtering
  - `user_id`: Tenant data isolation
  - `duplicate_group_id`: Relational foreign key

### 3. `duplicate_groups` Table
- `hash`: Indexed, Unique VARCHAR(64) SHA-256 signature
- `recoverable_size`: Computed as `(duplicate_count - 1) * file_size`
- `duplicate_count`: Number of physical copies sharing this exact hash

### 4. `quarantine` Table
- Stores complete recovery path metadata (`original_path`) so files can be restored with 100% precision.
- `restore_deadline`: Timestamp indicating when the safe quarantine window expires (default 30 days).

### 5. `audit_logs` Table
- Immutable compliance record of scans, quarantines, restores, and user role updates.
