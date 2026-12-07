import datetime
from sqlalchemy import Column, Integer, String, BigInteger, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from app.database import Base

class FileRecord(Base):
    __tablename__ = "files"

    id = Column(Integer, primary_key=True, index=True)
    path = Column(String(1024), index=True, nullable=False)
    file_name = Column(String(255), index=True, nullable=False)
    extension = Column(String(50), index=True, nullable=False)
    size = Column(BigInteger, index=True, nullable=False)
    hash = Column(String(64), index=True, nullable=True) # SHA-256
    category = Column(String(50), index=True, default="Other") # Documents, Images, Videos, Audio, Archives, Code, Other
    folder_path = Column(String(1024), index=True, nullable=False)
    created_date = Column(DateTime, nullable=True)
    modified_date = Column(DateTime, nullable=True)
    is_quarantined = Column(Boolean, default=False, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    duplicate_group_id = Column(Integer, ForeignKey("duplicate_groups.id"), nullable=True, index=True)

    # Relationships
    user = relationship("User", back_populates="files")
    duplicate_group = relationship("DuplicateGroup", back_populates="files")
    quarantine_record = relationship("QuarantineItem", back_populates="file", uselist=False, cascade="all, delete-orphan")
