from typing import Tuple

EXTENSION_CATEGORIES = {
    # Documents
    "pdf": "Documents", "doc": "Documents", "docx": "Documents",
    "xls": "Documents", "xlsx": "Documents", "ppt": "Documents", "pptx": "Documents",
    "txt": "Documents", "rtf": "Documents", "odt": "Documents", "csv": "Documents",
    "tsv": "Documents", "md": "Documents", "epub": "Documents",

    # Images
    "jpg": "Images", "jpeg": "Images", "png": "Images", "gif": "Images",
    "svg": "Images", "bmp": "Images", "webp": "Images", "tiff": "Images",
    "ico": "Images", "heic": "Images", "raw": "Images", "psd": "Images",

    # Videos
    "mp4": "Videos", "mkv": "Videos", "mov": "Videos", "avi": "Videos",
    "wmv": "Videos", "flv": "Videos", "webm": "Videos", "m4v": "Videos",
    "3gp": "Videos", "mpeg": "Videos",

    # Audio
    "mp3": "Audio", "wav": "Audio", "flac": "Audio", "aac": "Audio",
    "ogg": "Audio", "m4a": "Audio", "wma": "Audio", "mid": "Audio",

    # Archives
    "zip": "Archives", "tar": "Archives", "gz": "Archives", "7z": "Archives",
    "rar": "Archives", "bz2": "Archives", "xz": "Archives", "iso": "Archives",
    "dmg": "Archives",

    # Code & Development
    "py": "Code", "js": "Code", "ts": "Code", "tsx": "Code", "jsx": "Code",
    "html": "Code", "css": "Code", "json": "Code", "xml": "Code", "yaml": "Code",
    "yml": "Code", "sql": "Code", "c": "Code", "cpp": "Code", "h": "Code",
    "java": "Code", "cs": "Code", "go": "Code", "rs": "Code", "php": "Code",
    "sh": "Code", "ps1": "Code", "bat": "Code"
}

CATEGORY_COLORS = {
    "Documents": "#3b82f6",  # Blue
    "Images": "#10b981",     # Green
    "Videos": "#8b5cf6",     # Purple
    "Audio": "#f59e0b",      # Amber
    "Archives": "#ec4899",   # Pink
    "Code": "#06b6d4",       # Cyan
    "Other": "#64748b"       # Slate
}

def categorize_file(filename_or_ext: str) -> Tuple[str, str]:
    """Returns (category, color) based on file extension."""
    if "." in filename_or_ext:
        ext = filename_or_ext.rsplit(".", 1)[1].lower()
    else:
        ext = filename_or_ext.lower().lstrip(".")
        
    cat = EXTENSION_CATEGORIES.get(ext, "Other")
    color = CATEGORY_COLORS.get(cat, CATEGORY_COLORS["Other"])
    return cat, color
