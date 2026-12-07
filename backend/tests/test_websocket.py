import pytest
import asyncio
from fastapi.testclient import TestClient
from app.main import app

def test_websocket_connection_and_ping():
    client = TestClient(app)
    with client.websocket_connect("/ws/live") as websocket:
        # First message is connection greeting
        data = websocket.receive_json()
        assert data["type"] == "CONNECTION_ESTABLISHED"
        
        # Ping pong
        websocket.send_text("ping")
        resp = websocket.receive_text()
        assert resp == "pong"
