import datetime
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class ReportFilter(BaseModel):
    user_id: Optional[int] = None
    date_from: Optional[datetime.datetime] = None
    date_to: Optional[datetime.datetime] = None
    category: Optional[str] = None

class ReportSummary(BaseModel):
    generated_at: datetime.datetime
    report_title: str
    total_files: int
    total_size_bytes: int
    total_size_formatted: str
    duplicate_groups_count: int
    total_duplicate_files: int
    recoverable_bytes: int
    recoverable_bytes_formatted: str
    quarantined_files_count: int
    quarantined_bytes: int
    quarantined_bytes_formatted: str
    user_count: int
    top_categories: List[Dict[str, Any]]
