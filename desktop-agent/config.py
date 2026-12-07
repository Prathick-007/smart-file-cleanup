import os
from pathlib import Path

class AgentConfig:
    BACKEND_URL: str = os.getenv("BACKEND_URL", "http://localhost:8000/api/v1")
    AGENT_EMAIL: str = os.getenv("AGENT_EMAIL", "admin@smartcleanup.pro")
    AGENT_PASSWORD: str = os.getenv("AGENT_PASSWORD", "AdminPass123!")
    
    # Folders to monitor continuously
    DEFAULT_WATCH_DIR: str = os.getenv("WATCH_DIR", str(Path.home() / "Documents"))
    
    # Quarantine folder
    LOCAL_QUARANTINE_DIR: str = os.getenv("LOCAL_QUARANTINE_DIR", str(Path.home() / ".smart_cleanup_quarantine"))
    
    # Hashing options
    CHUNK_SIZE: int = 64 * 1024 # 64 KB
    MAX_WORKERS: int = 8
    HASH_ALGORITHM: str = "SHA-256"

agent_config = AgentConfig()
