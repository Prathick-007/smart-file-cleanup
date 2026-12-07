import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    user_email = Column(String(255), nullable=True)
    action = Column(String(100), nullable=False) # e.g. SCAN_START, SCAN_COMPLETE, QUARANTINE_FILE, RESTORE_FILE, DELETE_FILE, USER_ROLE_CHANGE
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    client_ip = Column(String(50), nullable=True)

    # Relationships
    user = relationship("User", back_populates="audit_logs")
