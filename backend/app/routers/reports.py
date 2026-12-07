from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.file import FileRecord
from app.services.auth_service import get_current_user, require_role
from app.services.report_generator import report_service
from app.utils.formatting import format_bytes
from sqlalchemy import func

router = APIRouter(prefix="/reports", tags=["Storage & Duplicate Reports"])

@router.get("/storage")
def get_storage_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return report_service.get_storage_summary(db, user_id=user_id_scope)

@router.get("/duplicates")
def get_duplicate_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id_scope = None if current_user.role in ["administrator", "manager"] else current_user.id
    return report_service.get_storage_summary(db, user_id=user_id_scope)

@router.get("/users")
def get_users_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(["administrator", "manager"]))
):
    users = db.query(User).all()
    report = []
    for u in users:
        file_count = db.query(FileRecord).filter(FileRecord.user_id == u.id, FileRecord.is_quarantined == False).count()
        used_bytes = db.query(func.sum(FileRecord.size)).filter(FileRecord.user_id == u.id, FileRecord.is_quarantined == False).scalar() or 0
        limit = u.storage_limit_bytes or (100 * 1024 * 1024 * 1024)
        pct = round((used_bytes / limit) * 100, 1)

        report.append({
            "user_id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "file_count": file_count,
            "used_bytes": used_bytes,
            "used_formatted": format_bytes(used_bytes),
            "quota_bytes": limit,
            "quota_formatted": format_bytes(limit),
            "quota_percentage": pct
        })
    return report

@router.get("/export/csv")
def export_csv_report(
    report_type: str = Query("duplicates"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    csv_data = report_service.export_csv(db, report_type=report_type)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=smart_cleanup_{report_type}_report.csv"}
    )

@router.get("/export/excel")
def export_excel_report(
    report_type: str = Query("duplicates"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    excel_bytes = report_service.export_excel(db, report_type=report_type)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=smart_cleanup_{report_type}_report.xlsx"}
    )

@router.get("/export/pdf")
def export_pdf_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pdf_bytes = report_service.export_pdf(db)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=smart_cleanup_storage_report.pdf"}
    )
