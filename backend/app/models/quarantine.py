import datetime
from sqlalchemy import Column, Integer, String, BigInteger, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class QuarantineItem(Base):
    __tablename__ = "quarantine"

    id = Column(Integer, primary_key=True, index=True)
    file_id = Column(Integer, ForeignKey("files.id"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    original_path = Column(String(1024), nullable=False)
    quarantine_path = Column(String(1024), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_size = Column(BigInteger, default=0, nullable=False)
    hash = Column(String(64), nullable=True)
    status = Column(String(50), default="quarantined", nullable=False) # quarantined, restored, permanently_deleted
    quarantined_at = Column(DateTime, default=datetime.datetime.utcnow)
    restore_deadline = Column(DateTime, nullable=False) # Auto-delete warning or threshold

    # Relationships
    user = relationship("User", back_populates="quarantine_items")
    file = relationship("FileRecord", back_populates="quarantine_record")
