from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.duplicate_group import DuplicateGroup
from app.models.file import FileRecord
from app.schemas.file import DuplicateGroupResponse, DuplicateFileItem
from app.services.auth_service import get_current_user
from app.services.duplicate_detector import duplicate_service

router = APIRouter(prefix="/duplicates", tags=["Duplicate Management"])

@router.get("", response_model=List[DuplicateGroupResponse])
def get_duplicates(
    category: Optional[str] = Query(None),
    min_size: Optional[int] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    groups = duplicate_service.get_duplicate_groups(db, current_user.id, category=category, min_size=min_size, limit=limit)
    response = []

    for g in groups:
        # Fetch associated files
        files = db.query(FileRecord).filter(FileRecord.duplicate_group_id == g.id).order_by(FileRecord.created_date.asc()).all()
        file_items = []
        for idx, f in enumerate(files):
            file_items.append(DuplicateFileItem(
                id=f.id,
                path=f.path,
                file_name=f.file_name,
                size=f.size,
                modified_date=f.modified_date,
                is_quarantined=f.is_quarantined,
                is_primary=(idx == 0) # oldest/first file marked as primary/original
            ))

        response.append(DuplicateGroupResponse(
            id=g.id,
            hash=g.hash,
            file_size=g.file_size,
            duplicate_count=g.duplicate_count,
            recoverable_size=g.recoverable_size,
            file_name=g.file_name,
            extension=g.extension,
            category=g.category,
            files=file_items
        ))

    return response

@router.get("/similar")
def get_similar_files(
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pairs = duplicate_service.find_similar_files(db, current_user.id, limit=limit)
    result = []
    for item in pairs:
        f1 = item["original_file"]
        f2 = item["similar_file"]
        result.append({
            "original": {
                "id": f1.id,
                "file_name": f1.file_name,
                "path": f1.path,
                "size": f1.size,
                "extension": f1.extension,
                "modified_date": f1.modified_date
            },
            "similar": {
                "id": f2.id,
                "file_name": f2.file_name,
                "path": f2.path,
                "size": f2.size,
                "extension": f2.extension,
                "modified_date": f2.modified_date
            },
            "similarity_score": item["similarity_score"],
            "match_reason": item["match_reason"]
        })
    return result
