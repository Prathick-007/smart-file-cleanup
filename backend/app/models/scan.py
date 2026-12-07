import datetime
from sqlalchemy import Column, Integer, String, BigInteger, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.database import Base

class ScanJob(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    target_folder = Column(String(1024), nullable=False)
    status = Column(String(50), default="pending", nullable=False) # pending, scanning, paused, completed, stopped, failed
    start_time = Column(DateTime, default=datetime.datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    files_processed = Column(Integer, default=0)
    total_files = Column(Integer, default=0)
    total_size_bytes = Column(BigInteger, default=0)
    duplicates_found = Column(Integer, default=0)
    recoverable_bytes = Column(BigInteger, default=0)
    current_file = Column(String(1024), nullable=True)
    throughput_fps = Column(Float, default=0.0)
    eta_seconds = Column(Integer, default=0)
    hash_algorithm = Column(String(20), default="SHA-256")
    recursive = Column(Integer, default=1)
    error_message = Column(String(1024), nullable=True)

    # Relationships
    user = relationship("User", back_populates="scans")
