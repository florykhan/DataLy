from fastapi import APIRouter

from app.routes import db_check
from app.routes import auth


api_router = APIRouter()

api_router.include_router(
    db_check.router,
    prefix="/db-check",
    tags=["Database"]
)

api_router.include_router(
    db_check.router,
    prefix="/auth",
    tags=["Auth"]
)