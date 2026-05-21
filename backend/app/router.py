from fastapi import APIRouter

from app.routes import db_check
from app.routes import auth
from app.routes import workspace


api_router = APIRouter()

api_router.include_router(
    db_check.router,
    prefix="/db-check",
    tags=["Database"]
)

api_router.include_router(
    auth.router,
    prefix="/auth",
    tags=["Auth"]
)

api_router.include_router(
    workspace.router,
    prefix="/workspaces",
    tags=["Workspaces"]
)