import datetime
from pydantic import BaseModel
from typing import Optional, List

class QuarantineRequest(BaseModel):
    file_id: Optional[int] = None
    file_path: Optional[str] = None
    reason: Optional[str] = "Identified duplicate candidate for safe cleanup"

class BatchQuarantineRequest(BaseModel):
    file_ids: List[int]

class RestoreRequest(BaseModel):
    quarantine_id: int

class BatchRestoreRequest(BaseModel):
    quarantine_ids: List[int]

class DeletePermanentlyRequest(BaseModel):
    quarantine_id: int

class BatchDeleteRequest(BaseModel):
    quarantine_ids: List[int]

class QuarantineItemResponse(BaseModel):
    id: int
    file_id: Optional[int]
    file_name: str
    original_path: str
    quarantine_path: str
    file_size: int
    file_size_formatted: str
    hash: Optional[str]
    status: str
    quarantined_at: datetime.datetime
    restore_deadline: datetime.datetime
    days_left: int

    class Config:
        from_attributes = True
