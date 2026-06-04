from fastapi import APIRouter

from app.routes import (
    workspace,
    db_check,
    auth,
    all_datasets,
    jobs,
    sql_editor,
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
    tags=[]
)

api_router.include_router(
    all_datasets.router,
    prefix="/datasets",
    tags=[]
)

api_router.include_router(
    jobs.router,
    prefix="/jobs",
    tags=["Jobs"]
)

api_router.include_router(
    sql_editor.router,
    prefix="/sql-editor",
    tags=["SQL Editor"]
)