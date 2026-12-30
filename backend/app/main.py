import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy import text
from app.config import settings
from app.database import engine, Base, SessionLocal
from app.seed import seed_database_defaults

# Import routers
from app.routers import auth, scan, dashboard, duplicates, files, quarantine, reports, agent_sync, ws, upload


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure persistent upload and quarantine directories exist on startup
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.QUARANTINE_DIR, exist_ok=True)

    # Ensure database tables are created and optionally seed initial admin from env
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_defaults(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise-grade cloud-connected Smart File Cleanup & Duplicate Detector platform",
    lifespan=lifespan
)

# Production CORS Configuration (driven by CORS_ORIGINS and FRONTEND_URL env vars)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

# Include routers under /api/v1
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(scan.router, prefix=settings.API_V1_STR)
app.include_router(dashboard.router, prefix=settings.API_V1_STR)
app.include_router(duplicates.router, prefix=settings.API_V1_STR)
app.include_router(files.router, prefix=settings.API_V1_STR)
app.include_router(quarantine.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(agent_sync.router, prefix=settings.API_V1_STR)
app.include_router(upload.router, prefix=settings.API_V1_STR)
app.include_router(ws.router)  # /ws/live

# Also include directly at root to satisfy exact endpoints like POST /auth/login
app.include_router(auth.router)
app.include_router(scan.router)
app.include_router(dashboard.router)
app.include_router(duplicates.router)
app.include_router(files.router)
app.include_router(quarantine.router)
app.include_router(reports.router)
app.include_router(upload.router)


@app.get("/", include_in_schema=False)
def root_redirect():
    frontend_target = f"{settings.FRONTEND_URL.rstrip('/')}/" if settings.FRONTEND_URL else "https://smart-file-cleanup.vercel.app/"
    return RedirectResponse(url=frontend_target, status_code=302)


@app.get("/health")
@app.get(f"{settings.API_V1_STR}/health")
def health_check():
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "database": db_status,
        "database_dialect": engine.dialect.name,
        "storage_ready": os.path.isdir(settings.UPLOAD_DIR) and os.path.isdir(settings.QUARANTINE_DIR),
        "engine": "active",
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=not settings.is_production)
