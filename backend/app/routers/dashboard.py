from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardSummaryResponse
from app.services.auth_service import get_current_user
from app.services.storage_analyzer import storage_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard Analytics"])

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Admins see system-wide aggregate; regular users see their monitored files
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id

    overview = storage_service.get_overview_stats(db, user_id=user_id_scope)
    sunburst = storage_service.get_sunburst_data(db, user_id=user_id_scope)
    duplicate_analysis = storage_service.get_duplicate_space_analysis(db, user_id=user_id_scope)
    categories = storage_service.get_storage_usage_pie(db, user_id=user_id_scope)
    size_dist = storage_service.get_size_distribution(db, user_id=user_id_scope)
    timeline = storage_service.get_activity_timeline(db, user_id=user_id_scope)

    return {
        "overview": overview,
        "sunburst": sunburst,
        "duplicate_analysis": duplicate_analysis,
        "categories": categories,
        "size_distribution": size_dist,
        "timeline": timeline
    }

@router.get("/charts")
def get_dashboard_charts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return {
        "categories": storage_service.get_storage_usage_pie(db, user_id=user_id_scope),
        "size_distribution": storage_service.get_size_distribution(db, user_id=user_id_scope),
        "duplicate_analysis": storage_service.get_duplicate_space_analysis(db, user_id=user_id_scope),
        "timeline": storage_service.get_activity_timeline(db, user_id=user_id_scope)
    }

@router.get("/sunburst")
def get_sunburst(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_sunburst_data(db, user_id=user_id_scope)

@router.get("/activity")
def get_activity_timeline(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return storage_service.get_activity_timeline(db, user_id=user_id_scope)
