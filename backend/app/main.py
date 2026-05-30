"""
DataLy FastAPI entrypoint — ingestion API and analytics metadata.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router as pipeline_router
from app.config import settings
from app.router import api_router as platform_router

app = FastAPI(
    title=settings.APP_NAME,
    description="DataLy data platform API — ingestion, lake storage, batch profiling",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pipeline: datasets upload/profile, jobs, health
app.include_router(pipeline_router, prefix="/api")
# Auth, workspaces, db-check (workspace-scoped dataset CRUD is separate from pipeline)
app.include_router(platform_router, prefix="/api")


@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "status": "ok",
        "docs": "/docs",
        "api": "/api",
    }
