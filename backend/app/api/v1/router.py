from fastapi import APIRouter

from app.api.v1.endpoints import health, db_check


api_router = APIRouter()

api_router.include_router(
    health.router,
    prefix="/health",
    tags=["Health"]
)

api_router.include_router(
    db_check.router,
    prefix="/db-check",
    tags=["Database"]
)