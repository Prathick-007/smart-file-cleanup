import os
import shutil
import uuid
from pathlib import Path
from typing import Optional
from config import agent_config

class LocalQuarantineManager:
    def __init__(self, quarantine_base: str = None):
        self.vault_dir = Path(quarantine_base or agent_config.LOCAL_QUARANTINE_DIR)
        self.vault_dir.mkdir(parents=True, exist_ok=True)

    def isolate_file(self, file_path: str) -> Optional[str]:
        """Safely moves a local file into the quarantine vault."""
        src = Path(file_path)
        if not src.exists() or not src.is_file():
            return None

        vault_name = f"{uuid.uuid4().hex}_{src.name}"
        dest = self.vault_dir / vault_name
        shutil.move(str(src), str(dest))
        return str(dest)

    def restore_file(self, quarantined_path: str, original_path: str) -> bool:
        """Restores an isolated file back to original filesystem destination."""
        q_file = Path(quarantined_path)
        orig = Path(original_path)
        if not q_file.exists():
            return False

        orig.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(q_file), str(orig))
        return True

    def purge_file(self, quarantined_path: str) -> bool:
        """Permanently erases an isolated file from quarantine vault."""
        q_file = Path(quarantined_path)
        if q_file.exists():
            q_file.unlink()
            return True
        return False

local_quarantine = LocalQuarantineManager()
