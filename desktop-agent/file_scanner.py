import os
import hashlib
from pathlib import Path
from typing import List, Dict, Tuple, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed
from config import agent_config

def compute_chunked_sha256(file_path: Path) -> Optional[str]:
    """Streams file through SHA-256 hasher in 64KB chunks to maintain < 512MB memory."""
    hasher = hashlib.sha256()
    try:
        with open(file_path, "rb") as f:
            while chunk := f.read(agent_config.CHUNK_SIZE):
                hasher.update(chunk)
        return hasher.hexdigest()
    except (PermissionError, OSError):
        return None

class LocalFileScanner:
    def __init__(self, target_directory: str, max_workers: int = None):
        self.target_dir = Path(target_directory)
        self.max_workers = max_workers or agent_config.MAX_WORKERS

    def scan_directory(self, recursive: bool = True, ignore_hidden: bool = True) -> Tuple[List[dict], int]:
        """
        Fast two-phase scan:
        Phase 1: Fast filesystem traversal + size grouping
        Phase 2: Multithreaded SHA-256 generation ONLY for size collisions
        """
        if not self.target_dir.exists():
            raise FileNotFoundError(f"Directory {self.target_dir} not found.")

        print(f"[*] Starting local directory scan on: {self.target_dir}")
        files_by_size: Dict[int, List[Path]] = {}
        all_file_items: List[dict] = []

        # Traverse filesystem
        if recursive:
            file_iterator = self.target_dir.rglob("*")
        else:
            file_iterator = self.target_dir.glob("*")

        for p in file_iterator:
            try:
                if not p.is_file():
                    continue
                rel_parts = p.relative_to(self.target_dir).parts
                if ignore_hidden and (p.name.startswith(".") or any(part.startswith(".") for part in rel_parts)):
                    continue

                sz = p.stat().st_size
                files_by_size.setdefault(sz, []).append(p)
            except (PermissionError, OSError):
                continue

        total_files = sum(len(paths) for paths in files_by_size.values())
        print(f"[*] Discovered {total_files} files across {len(files_by_size)} size buckets.")

        # Multi-threaded hashing for files sharing identical size
        candidate_paths = []
        for sz, paths in files_by_size.items():
            if sz > 0 and len(paths) >= 2:
                candidate_paths.extend(paths)

        print(f"[*] Computing SHA-256 hashes concurrently for {len(candidate_paths)} candidate files...")
        hashes: Dict[Path, str] = {}
        with ThreadPoolExecutor(max_workers=self.max_workers) as executor:
            future_to_path = {executor.submit(compute_chunked_sha256, p): p for p in candidate_paths}
            for future in as_completed(future_to_path):
                p = future_to_path[future]
                try:
                    h = future.result()
                    if h:
                        hashes[p] = h
                except Exception:
                    pass

        # Package file metadata
        for sz, paths in files_by_size.items():
            for p in paths:
                try:
                    stat = p.stat()
                    all_file_items.append({
                        "path": str(p.resolve()),
                        "file_name": p.name,
                        "extension": p.suffix.lstrip(".").lower(),
                        "size": sz,
                        "hash": hashes.get(p),
                        "folder_path": str(p.parent.resolve()),
                        "modified_date": stat.st_mtime,
                        "created_date": stat.st_ctime
                    })
                except Exception:
                    continue

        return all_file_items, len(candidate_paths)
