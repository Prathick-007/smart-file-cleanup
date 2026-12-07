import time
from pathlib import Path
from typing import Callable
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler, FileCreatedEvent, FileModifiedEvent, FileDeletedEvent, FileMovedEvent

class LiveFolderWatcher(FileSystemEventHandler):
    def __init__(self, callback: Callable[[dict], None]):
        super().__init__()
        self.callback = callback

    def on_created(self, event):
        if not event.is_directory:
            p = Path(event.src_path)
            try:
                sz = p.stat().st_size if p.exists() else 0
                self.callback({
                    "event_type": "created",
                    "path": str(p.resolve()),
                    "file_name": p.name,
                    "size": sz
                })
            except Exception:
                pass

    def on_modified(self, event):
        if not event.is_directory:
            p = Path(event.src_path)
            try:
                sz = p.stat().st_size if p.exists() else 0
                self.callback({
                    "event_type": "modified",
                    "path": str(p.resolve()),
                    "file_name": p.name,
                    "size": sz
                })
            except Exception:
                pass

    def on_deleted(self, event):
        if not event.is_directory:
            p = Path(event.src_path)
            self.callback({
                "event_type": "deleted",
                "path": str(p.resolve()),
                "file_name": p.name,
                "size": 0
            })

    def on_moved(self, event):
        if not event.is_directory:
            src = Path(event.src_path)
            dest = Path(event.dest_path)
            try:
                sz = dest.stat().st_size if dest.exists() else 0
                self.callback({
                    "event_type": "moved",
                    "path": str(dest.resolve()),
                    "file_name": dest.name,
                    "old_path": str(src.resolve()),
                    "size": sz
                })
            except Exception:
                pass

def start_watching(directory: str, callback: Callable[[dict], None]) -> Observer:
    """Spawns background watchdog observer on directory."""
    event_handler = LiveFolderWatcher(callback)
    observer = Observer()
    observer.schedule(event_handler, path=directory, recursive=True)
    observer.start()
    return observer
