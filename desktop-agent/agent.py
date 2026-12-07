import os
import sys
import time
import argparse
import requests
from pathlib import Path
from config import agent_config
from file_scanner import LocalFileScanner
from file_watcher import start_watching

class SmartFileCleanupAgent:
    def __init__(self, backend_url: str, email: str, password: str):
        self.backend_url = backend_url.rstrip("/")
        self.email = email
        self.password = password
        self.token = None

    def authenticate(self) -> bool:
        """Authenticates with FastAPI cloud backend to retrieve JWT bearer token."""
        print(f"[*] Authenticating agent with backend at {self.backend_url}...")
        try:
            resp = requests.post(
                f"{self.backend_url}/auth/login",
                json={"email": self.email, "password": self.password},
                timeout=10
            )
            if resp.status_code == 200:
                data = resp.json()
                self.token = data["access_token"]
                print(f"[+] Agent authenticated successfully as: {data['name']} ({data['role']})")
                return True
            else:
                print(f"[-] Authentication failed: {resp.status_code} - {resp.text}")
                return False
        except Exception as e:
            print(f"[-] Connection error while reaching backend: {e}")
            return False

    def sync_batch(self, files: list) -> bool:
        """Pushes scanned batch of files and computed duplicate hashes to cloud backend."""
        if not self.token:
            print("[-] Cannot sync: Not authenticated.")
            return False

        headers = {"Authorization": f"Bearer {self.token}"}
        print(f"[*] Syncing batch of {len(files)} files to backend...")
        try:
            # Chunk files into batches of 250 for smooth network throughput
            chunk_size = 250
            for i in range(0, len(files), chunk_size):
                sub_batch = files[i:i + chunk_size]
                resp = requests.post(
                    f"{self.backend_url}/agent/sync/batch",
                    json={"files": sub_batch},
                    headers=headers,
                    timeout=20
                )
                if resp.status_code != 200:
                    print(f"[-] Failed to sync sub-batch {i}: {resp.status_code}")
                    return False

            print("[+] Successfully synced all file records to cloud backend.")
            return True
        except Exception as e:
            print(f"[-] Error syncing to backend: {e}")
            return False

    def on_live_file_event(self, event_data: dict):
        """Dispatches live Watchdog file system events (created, modified, deleted, moved) to backend."""
        if not self.token:
            return

        headers = {"Authorization": f"Bearer {self.token}"}
        try:
            print(f"[LIVE EVENT] {event_data['event_type'].upper()}: {event_data.get('file_name')} ({event_data.get('path')})")
            requests.post(
                f"{self.backend_url}/agent/sync/file-event",
                json=event_data,
                headers=headers,
                timeout=5
            )
        except Exception as e:
            print(f"[-] Failed to push live event: {e}")

    def run(self, watch_directory: str, scan_first: bool = True):
        p = Path(watch_directory)
        if not p.exists():
            print(f"[*] Target directory '{watch_directory}' not found. Creating it...")
            p.mkdir(parents=True, exist_ok=True)

        if not self.authenticate():
            print("[-] Exiting: Agent failed to establish authenticated session.")
            return

        if scan_first:
            scanner = LocalFileScanner(watch_directory)
            files, candidates = scanner.scan_directory()
            print(f"[+] Initial scan complete: {len(files)} files found, {candidates} hash candidates.")
            self.sync_batch(files)

        print(f"[*] Starting continuous real-time filesystem monitoring on: {watch_directory}")
        observer = start_watching(watch_directory, self.on_live_file_event)
        
        try:
            print("[+] Desktop Agent is actively monitoring. Press Ctrl+C to terminate.")
            while True:
                time.sleep(1)
        except KeyboardInterrupt:
            print("\n[*] Stopping folder observer...")
            observer.stop()
        observer.join()
        print("[+] Agent gracefully terminated.")

def main():
    parser = argparse.ArgumentParser(description="Smart File Cleanup & Duplicate Detector Desktop Agent")
    parser.add_argument("--dir", default=agent_config.DEFAULT_WATCH_DIR, help="Directory to monitor and scan")
    parser.add_argument("--backend", default=agent_config.BACKEND_URL, help="FastAPI backend endpoint")
    parser.add_argument("--email", default=agent_config.AGENT_EMAIL, help="User account email")
    parser.add_argument("--password", default=agent_config.AGENT_PASSWORD, help="User account password")
    parser.add_argument("--no-scan", action="store_true", help="Skip initial complete scan and only watch live events")

    args = parser.parse_args()

    agent = SmartFileCleanupAgent(
        backend_url=args.backend,
        email=args.email,
        password=args.password
    )
    agent.run(args.dir, scan_first=not args.no_scan)

if __name__ == "__main__":
    main()
