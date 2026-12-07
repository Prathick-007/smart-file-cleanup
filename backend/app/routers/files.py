from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database import get_db
from app.models.user import User
from app.models.file import FileRecord
from app.schemas.file import LargestFileResponse, LargestFolderResponse, CategoryBreakdownItem, SizeDistributionItem, FileResponse
from app.services.auth_service import get_current_user
from app.services.storage_analyzer import storage_service
from app.utils.formatting import format_bytes

router = APIRouter(tags=["Storage & File Exploration"])

@router.get("/largest-files", response_model=List[LargestFileResponse])
def get_largest_files(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_largest_files(db, user_id=user_id_scope, limit=limit)

@router.get("/largest-folders", response_model=List[LargestFolderResponse])
def get_largest_folders(
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_largest_folders(db, user_id=user_id_scope, limit=limit)

@router.get("/storage/categories")
def get_storage_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_storage_usage_pie(db, user_id=user_id_scope)

@router.get("/storage/distribution")
def get_storage_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_size_distribution(db, user_id=user_id_scope)

@router.get("/empty-folders")
def get_empty_folders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_empty_folders_list(db, user_id=user_id_scope)

@router.get("/files", response_model=List[FileResponse])
def search_and_filter_files(
    category: Optional[str] = Query(None),
    extension: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(FileRecord).filter(FileRecord.is_quarantined == False)
    if current_user.role not in ["administrator", "manager"]:
        query = query.filter(FileRecord.user_id == current_user.id)

    if category and category != "All":
        query = query.filter(FileRecord.category == category)
    if extension and extension != "All":
        query = query.filter(FileRecord.extension == extension.lower().lstrip("."))
    if search:
        query = query.filter(FileRecord.file_name.ilike(f"%{search}%"))

    return query.order_by(FileRecord.size.desc()).offset(skip).limit(limit).all()
