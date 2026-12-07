import datetime
from sqlalchemy import Column, Integer, String, DateTime, Boolean, BigInteger
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="user", nullable=False) # user, manager, administrator
    storage_limit_bytes = Column(BigInteger, default=100 * 1024 * 1024 * 1024) # 100 GB default
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    files = relationship("FileRecord", back_populates="user", cascade="all, delete-orphan")
    scans = relationship("ScanJob", back_populates="user", cascade="all, delete-orphan")
    quarantine_items = relationship("QuarantineItem", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")
