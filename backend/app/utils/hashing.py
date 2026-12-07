import hashlib
import os
from typing import Optional

CHUNK_SIZE = 64 * 1024 # 64 KB chunk size for efficient streaming I/O

def compute_file_hash(file_path: str, algorithm: str = "SHA-256") -> Optional[str]:
    """
    Computes streaming cryptographic hash of a file using chunked reads
    to maintain minimal memory footprint (< 512 MB even on multi-GB files).
    """
    if not os.path.exists(file_path) or not os.path.isfile(file_path):
        return None

    algo = algorithm.upper().replace("-", "")
    if algo == "MD5":
        hasher = hashlib.md5()
    elif algo == "SHA1":
        hasher = hashlib.sha1()
    else:
        hasher = hashlib.sha256()

    try:
        with open(file_path, "rb") as f:
            while chunk := f.read(CHUNK_SIZE):
                hasher.update(chunk)
        return hasher.hexdigest()
    except (PermissionError, OSError):
        return None

def compute_quick_partial_hash(file_path: str) -> Optional[str]:
    """
    Quickly hash the first 8KB of large files for ultra-fast candidate pre-filtering
    before triggering full SHA-256 hashing on large 100,000+ file trees.
    """
    if not os.path.exists(file_path) or not os.path.isfile(file_path):
        return None
        
    hasher = hashlib.sha256()
    try:
        size = os.path.getsize(file_path)
        with open(file_path, "rb") as f:
            hasher.update(f.read(8192))
            if size > 16384:
                # Also include tail 8KB
                f.seek(-8192, os.SEEK_END)
                hasher.update(f.read(8192))
        return hasher.hexdigest()
    except (PermissionError, OSError):
        return None
