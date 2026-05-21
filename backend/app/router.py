from fastapi import APIRouter

from app.routes import (
    workspace,
    db_check,
    datasets,
    uploads,
    auth
)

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

api_router.include_router(
    datasets.router,
    prefix="/datasets",
    tags=["Datasets"]
)


api_router.include_router(
    uploads.router,
    prefix="/uploads",
    tags=["Uploads"]
)