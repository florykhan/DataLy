from fastapi import APIRouter

from app.api.v1.endpoints import datasets, health, uploads

api_router = APIRouter()

api_router.include_router(health.router, prefix="/health", tags=["Health"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["Uploads"])
api_router.include_router(datasets.router, prefix="/datasets", tags=["Datasets"])
