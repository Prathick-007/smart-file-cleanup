import datetime
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class OverviewCardStats(BaseModel):
    total_files_scanned: int
    duplicate_files_found: int
    recoverable_storage_bytes: int
    recoverable_storage_formatted: str
    largest_folder_name: str
    largest_folder_size_formatted: str
    empty_folders_count: int
    active_users_count: int
    scan_duration_formatted: str
    detection_accuracy: str

class SunburstChildNode(BaseModel):
    name: str
    value: int
    value_formatted: str
    count: int

class SunburstCategoryNode(BaseModel):
    name: str
    value: int
    value_formatted: str
    color: str
    children: List[SunburstChildNode]

class SunburstData(BaseModel):
    name: str
    total_size: int
    total_size_formatted: str
    children: List[SunburstCategoryNode]

class DuplicateSpaceAnalysis(BaseModel):
    duplicate_storage_bytes: int
    duplicate_storage_formatted: str
    original_storage_bytes: int
    original_storage_formatted: str
    total_storage_bytes: int
    total_storage_formatted: str
    recovery_percentage: float

class ActivityTimelinePoint(BaseModel):
    date: str
    created_files: int
    modified_files: int
    deleted_files: int
    growth_mb: float

class DashboardSummaryResponse(BaseModel):
    overview: OverviewCardStats
    sunburst: SunburstData
    duplicate_analysis: DuplicateSpaceAnalysis
    categories: List[Dict[str, Any]]
    size_distribution: List[Dict[str, Any]]
    timeline: List[ActivityTimelinePoint]
