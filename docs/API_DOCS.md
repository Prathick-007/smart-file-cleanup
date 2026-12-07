# REST & WebSocket API Documentation

All API endpoints are prefixed with `/api/v1` (with convenience root fallbacks for authentication and common operations).

---

## 1. Authentication Endpoints

### `POST /auth/register`
Creates a new tenant user account.
- **Request Body:**
  ```json
  {
    "name": "Alex Rivera",
    "email": "alex@smartcleanup.pro",
    "password": "UserPass123!",
    "role": "user"
  }
  ```
- **Response (200 OK):** User metadata object.

### `POST /auth/login`
Authenticates user and returns JWT bearer token.
- **Request Body:**
  ```json
  {
    "email": "admin@smartcleanup.pro",
    "password": "AdminPass123!"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "user_id": 1,
    "name": "Enterprise Admin",
    "email": "admin@smartcleanup.pro",
    "role": "administrator"
  }
  ```

### `GET /auth/me`
Returns current authenticated user profile. Requires `Bearer <token>`.

### `GET /auth/users`
Returns list of all registered users (Admin / Manager only).

### `PUT /auth/users/{user_id}/role`
Updates a user's role (Admin only).

---

## 2. Scan Engine Endpoints

### `POST /scan/start`
Starts a background folder scan.
- **Request Body:**
  ```json
  {
    "folder_path": "C:/Projects",
    "recursive": true,
    "exclude_extensions": ["tmp", "log"],
    "ignore_hidden": true,
    "min_file_size_bytes": 0,
    "hash_algorithm": "SHA-256"
  }
  ```

### `POST /scan/pause/{scan_id}`
Pauses an ongoing scan job.

### `POST /scan/resume/{scan_id}`
Resumes a paused scan job.

### `POST /scan/stop/{scan_id}`
Terminates a running scan job.

### `GET /scan/status`
Returns real-time progress percentage, current file, throughput (fps), and ETA.

### `GET /scan/browse?path=...`
Safely enumerates directory contents for the frontend folder picker.

---

## 3. Analytics & Duplicate Endpoints

### `GET /dashboard/summary`
Returns comprehensive dashboard overview stats, sunburst hierarchical tree, categorical shares, size brackets, and 7-day timeline.

### `GET /duplicates`
Returns all detected duplicate groups with nested file records and primary original designation.
- **Query Parameters:** `category`, `min_size`, `limit`.

### `GET /duplicates/similar`
Returns near-duplicate candidates identified by naming patterns or near-identical sizes (&lt; 2% delta).

### `GET /largest-files?limit=50`
Returns top files ranked by byte size.

### `GET /largest-folders?limit=30`
Returns directory-level rollups with relative percentage proportions.

---

## 4. Quarantine & Recovery Endpoints

### `POST /quarantine/add`
Safely moves a duplicate file into the quarantine vault.
- **Request Body:** `{"file_id": 4, "reason": "Redundant duplicate copy"}`

### `POST /quarantine/restore`
Restores a quarantined file back to its original filesystem location.
- **Request Body:** `{"quarantine_id": 1}`

### `DELETE /quarantine/delete/{quarantine_id}`
Permanently erases an isolated file from disk.

### `GET /quarantine/list?status_filter=quarantined`
Lists all items currently in vault with days left before deadline.

---

## 5. Reports & Exports

- `GET /reports/storage`: Executive storage summary.
- `GET /reports/users`: User consumption and quota audit.
- `GET /reports/export/csv?report_type=duplicates`: Generates streaming CSV.
- `GET /reports/export/excel?report_type=duplicates`: Generates streaming `.xlsx` file.
- `GET /reports/export/pdf`: Generates streaming formatted PDF audit report.

---

## 6. Real-Time WebSockets

### `WebSocket /ws/live`
Bi-directional WebSocket connection for:
- Scan progress updates (`SCAN_PROGRESS`)
- Desktop agent file events (`FILE_EVENT`)
- System alerts and notifications (`NOTIFICATION`)
- Client keepalive ping/pong
