@echo off
echo Starting Smart File Cleanup & Duplicate Detector Pro...

start "SmartCleanup Backend (Port 8000)" cmd /k "cd /d C:\Users\DELL\.gemini\antigravity\scratch\smart-file-cleanup\backend && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
timeout /t 2 /nobreak >nul
start "SmartCleanup Frontend (Port 5173)" cmd /k "cd /d C:\Users\DELL\.gemini\antigravity\scratch\smart-file-cleanup\frontend && C:\Users\DELL\.gemini\antigravity\scratch\tools\node\npm.cmd run dev -- --host 127.0.0.1 --port 5173"

echo.
echo Website will be ready at: http://127.0.0.1:5173/
echo Backend API Docs:        http://127.0.0.1:8000/docs
pause
