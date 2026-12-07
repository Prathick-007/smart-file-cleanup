import datetime
from pydantic import BaseModel
from typing import Optional, List

class ScanStartRequest(BaseModel):
    folder_path: str
    recursive: bool = True
    exclude_extensions: Optional[List[str]] = []
    ignore_hidden: bool = True
    min_file_size_bytes: int = 0
    hash_algorithm: str = "SHA-256"

class ScanStatusResponse(BaseModel):
    id: int
    target_folder: str
    status: str # pending, scanning, paused, completed, stopped, failed
    start_time: Optional[datetime.datetime]
    end_time: Optional[datetime.datetime]
    files_processed: int
    total_files: int
    total_size_bytes: int
    total_size_formatted: str
    duplicates_found: int
    recoverable_bytes: int
    recoverable_bytes_formatted: str
    current_file: Optional[str]
    throughput_fps: float
    eta_seconds: int
    progress_percentage: float
    error_message: Optional[str]

    class Config:
        from_attributes = True

class FolderBrowseItem(BaseModel):
    path: str
    name: str
    is_directory: bool
    size: Optional[int] = None
