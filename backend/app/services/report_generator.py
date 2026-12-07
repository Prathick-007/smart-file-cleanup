import io
import csv
import datetime
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.file import FileRecord
from app.models.duplicate_group import DuplicateGroup
from app.models.quarantine import QuarantineItem
from app.models.user import User
from app.utils.formatting import format_bytes
import openpyxl
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors

class ReportGeneratorService:
    @staticmethod
    def get_storage_summary(db: Session, user_id: int = None) -> Dict[str, Any]:
        file_q = db.query(FileRecord).filter(FileRecord.is_quarantined == False)
        if user_id:
            file_q = file_q.filter(FileRecord.user_id == user_id)

        total_files = file_q.count()
        total_size = file_q.with_entities(func.sum(FileRecord.size)).scalar() or 0
        
        dup_groups = db.query(DuplicateGroup).filter(DuplicateGroup.duplicate_count > 1).count()
        dup_files = db.query(func.sum(DuplicateGroup.duplicate_count)).scalar() or 0
        recoverable_bytes = db.query(func.sum(DuplicateGroup.recoverable_size)).scalar() or 0

        quarantine_q = db.query(QuarantineItem).filter(QuarantineItem.status == "quarantined")
        if user_id:
            quarantine_q = quarantine_q.filter(QuarantineItem.user_id == user_id)
        quarantine_cnt = quarantine_q.count()
        quarantine_bytes = quarantine_q.with_entities(func.sum(QuarantineItem.file_size)).scalar() or 0

        user_count = db.query(User).count()

        # Category Breakdown
        cat_stats = db.query(
            FileRecord.category,
            func.count(FileRecord.id).label("cnt"),
            func.sum(FileRecord.size).label("sz")
        ).filter(FileRecord.is_quarantined == False).group_by(FileRecord.category).all()

        top_categories = [{
            "category": c[0] or "Other",
            "file_count": c[1],
            "total_size": c[2] or 0,
            "total_size_formatted": format_bytes(c[2] or 0)
        } for c in cat_stats]

        return {
            "generated_at": datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
            "report_title": "Enterprise Storage & Duplicate Analysis Audit",
            "total_files": total_files,
            "total_size_bytes": total_size,
            "total_size_formatted": format_bytes(total_size),
            "duplicate_groups_count": dup_groups,
            "total_duplicate_files": dup_files,
            "recoverable_bytes": recoverable_bytes,
            "recoverable_bytes_formatted": format_bytes(recoverable_bytes),
            "quarantined_files_count": quarantine_cnt,
            "quarantined_bytes": quarantine_bytes,
            "quarantined_bytes_formatted": format_bytes(quarantine_bytes),
            "user_count": user_count,
            "top_categories": top_categories
        }

    @staticmethod
    def export_csv(db: Session, report_type: str = "duplicates") -> str:
        output = io.StringIO()
        writer = csv.writer(output)

        if report_type == "duplicates":
            writer.writerow(["Group ID", "File Name", "Hash (SHA-256)", "File Size (Bytes)", "Duplicate Copies", "Recoverable Space", "Category"])
            groups = db.query(DuplicateGroup).order_by(DuplicateGroup.recoverable_size.desc()).all()
            for g in groups:
                writer.writerow([g.id, g.file_name, g.hash, g.file_size, g.duplicate_count, format_bytes(g.recoverable_size), g.category])
        elif report_type == "quarantine":
            writer.writerow(["Quarantine ID", "File Name", "Original Path", "Size", "Status", "Quarantined At", "Restore Deadline"])
            items = db.query(QuarantineItem).all()
            for it in items:
                writer.writerow([it.id, it.file_name, it.original_path, format_bytes(it.file_size), it.status, str(it.quarantined_at), str(it.restore_deadline)])
        else: # storage
            writer.writerow(["File ID", "File Name", "Extension", "Category", "Size (Bytes)", "Size Formatted", "Path", "Modified Date"])
            files = db.query(FileRecord).filter(FileRecord.is_quarantined == False).order_by(FileRecord.size.desc()).limit(1000).all()
            for f in files:
                writer.writerow([f.id, f.file_name, f.extension, f.category, f.size, format_bytes(f.size), f.path, str(f.modified_date)])

        return output.getvalue()

    @staticmethod
    def export_excel(db: Session, report_type: str = "duplicates") -> bytes:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Storage Report"

        # Header styling
        headers = ["ID", "File Name", "Size", "Category", "Copies", "Recoverable Space", "Hash"]
        ws.append(headers)

        groups = db.query(DuplicateGroup).order_by(DuplicateGroup.recoverable_size.desc()).limit(500).all()
        for g in groups:
            ws.append([g.id, g.file_name, format_bytes(g.file_size), g.category, g.duplicate_count, format_bytes(g.recoverable_size), g.hash])

        out = io.BytesIO()
        wb.save(out)
        return out.getvalue()

    @staticmethod
    def export_pdf(db: Session) -> bytes:
        summary = ReportGeneratorService.get_storage_summary(db)
        buffer = io.BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        p.setTitle("Smart File Cleanup Executive Storage Report")

        # Draw Header
        p.setFillColor(colors.HexColor("#1e293b")) # Slate-900
        p.rect(0, 730, 612, 62, fill=True, stroke=False)
        
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 18)
        p.drawString(40, 755, "Smart File Cleanup Pro - Storage Audit Report")

        p.setFont("Helvetica", 10)
        p.drawString(40, 740, f"Generated: {summary['generated_at']} | Scope: Organization Storage Analysis")

        # Key Metrics Grid
        p.setFillColor(colors.HexColor("#0f172a"))
        p.setFont("Helvetica-Bold", 14)
        p.drawString(40, 690, "Executive Storage Summary")

        metrics = [
            ("Total Scanned Files", f"{summary['total_files']:,}"),
            ("Total Storage Analyzed", summary["total_size_formatted"]),
            ("Duplicate Groups Detected", f"{summary['duplicate_groups_count']:,}"),
            ("Identified Duplicate Files", f"{summary['total_duplicate_files']:,}"),
            ("Recoverable Storage Space", summary["recoverable_bytes_formatted"]),
            ("Quarantined File Vault", f"{summary['quarantined_files_count']} files ({summary['quarantined_bytes_formatted']})"),
            ("Active Users Monitored", f"{summary['user_count']} active users")
        ]

        y = 655
        p.setFont("Helvetica", 11)
        for label, val in metrics:
            p.setFillColor(colors.HexColor("#475569"))
            p.drawString(50, y, f"• {label}:")
            p.setFillColor(colors.HexColor("#0f172a"))
            p.setFont("Helvetica-Bold", 11)
            p.drawString(250, y, val)
            p.setFont("Helvetica", 11)
            y -= 25

        # Top Categories Breakdown
        y -= 20
        p.setFillColor(colors.HexColor("#0f172a"))
        p.setFont("Helvetica-Bold", 14)
        p.drawString(40, y, "Category Storage Breakdown")
        y -= 25

        p.setFont("Helvetica-Bold", 10)
        p.setFillColor(colors.HexColor("#334155"))
        p.drawString(50, y, "Category")
        p.drawString(180, y, "File Count")
        p.drawString(300, y, "Storage Usage")
        y -= 5
        p.line(50, y, 520, y)
        y -= 18

        p.setFont("Helvetica", 10)
        for cat in summary["top_categories"]:
            p.setFillColor(colors.HexColor("#1e293b"))
            p.drawString(50, y, cat["category"])
            p.drawString(180, y, f"{cat['file_count']:,}")
            p.drawString(300, y, cat["total_size_formatted"])
            y -= 20
            if y < 60:
                p.showPage()
                y = 700

        # Footer
        p.setFont("Helvetica-Oblique", 9)
        p.setFillColor(colors.HexColor("#64748b"))
        p.drawString(40, 30, "Generated by Smart File Cleanup Pro SaaS Engine • Confidential Enterprise Report")

        p.showPage()
        p.save()
        return buffer.getvalue()

report_service = ReportGeneratorService()
