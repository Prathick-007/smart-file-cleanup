import json
from typing import List, Dict, Any
from fastapi import WebSocket

class WebSocketManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_json(self, data: Dict[str, Any]):
        for connection in list(self.active_connections):
            try:
                await connection.send_json(data)
            except Exception:
                self.disconnect(connection)

    async def broadcast_scan_progress(self, scan_data: Dict[str, Any]):
        await self.broadcast_json({
            "type": "SCAN_PROGRESS",
            "data": scan_data
        })

    async def broadcast_file_event(self, event_type: str, file_data: Dict[str, Any]):
        await self.broadcast_json({
            "type": "FILE_EVENT",
            "event": event_type,
            "data": file_data
        })

    async def broadcast_notification(self, title: str, message: str, level: str = "info"):
        await self.broadcast_json({
            "type": "NOTIFICATION",
            "data": {
                "title": title,
                "message": message,
                "level": level
            }
        })

ws_manager = WebSocketManager()
