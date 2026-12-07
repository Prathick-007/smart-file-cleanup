import datetime
from pydantic import BaseModel
from typing import List, Optional

class FileResponse(BaseModel):
    id: int
    path: str
    file_name: str
    extension: str
    size: int
    hash: Optional[str]
    category: str
    folder_path: str
    created_date: Optional[datetime.datetime]
    modified_date: Optional[datetime.datetime]
    is_quarantined: bool
    user_id: int
    duplicate_group_id: Optional[int]

    class Config:
        from_attributes = True

class DuplicateFileItem(BaseModel):
    id: int
    path: str
    file_name: str
    size: int
    modified_date: Optional[datetime.datetime]
    is_quarantined: bool
    is_primary: bool = False

class DuplicateGroupResponse(BaseModel):
    id: int
    hash: str
    file_size: int
    duplicate_count: int
    recoverable_size: int
    file_name: Optional[str]
    extension: Optional[str]
    category: Optional[str]
    files: List[DuplicateFileItem]

    class Config:
        from_attributes = True

class LargestFileResponse(BaseModel):
    id: int
    path: str
    file_name: str
    extension: str
    size: int
    size_formatted: str
    category: str
    modified_date: Optional[datetime.datetime]

class LargestFolderResponse(BaseModel):
    folder_path: str
    folder_name: str
    total_size: int
    total_size_formatted: str
    file_count: int
    percentage_of_total: float

class CategoryBreakdownItem(BaseModel):
    category: str
    count: int
    total_size: int
    total_size_formatted: str
    percentage: float

class SizeDistributionItem(BaseModel):
    range_label: str
    count: int
    total_size: int
    color: str

class EmptyFolderItem(BaseModel):
    path: str
    created_date: Optional[datetime.datetime]
