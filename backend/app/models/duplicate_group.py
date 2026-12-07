import datetime
from sqlalchemy import Column, Integer, String, BigInteger, DateTime
from sqlalchemy.orm import relationship
from app.database import Base

class DuplicateGroup(Base):
    __tablename__ = "duplicate_groups"

    id = Column(Integer, primary_key=True, index=True)
    hash = Column(String(64), unique=True, index=True, nullable=False)
    file_size = Column(BigInteger, nullable=False) # Size of an individual file in this group
    duplicate_count = Column(Integer, default=1, nullable=False) # Total copies
    recoverable_size = Column(BigInteger, default=0, nullable=False) # (duplicate_count - 1) * file_size
    file_name = Column(String(255), nullable=True) # representative name
    extension = Column(String(50), nullable=True)
    category = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    files = relationship("FileRecord", back_populates="duplicate_group")
