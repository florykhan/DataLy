from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.dataset import Dataset
from app.schemas.sql_editor import SQLExecRequest, SQLExecResponse
from app.dependencies.auth import get_current_user
from app.routes.datasets import router as datasets_router
from app.services.duckdb_service import execute_query
from app.services.sql_editor_service import extract_table_names, replace_table_names

router = APIRouter()

@router.post("/execute")
def execute_sql_query(
    payload: SQLExecRequest,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
    ):
    datasets = (
        db.query(Dataset)
        .filter(Dataset.workspace_id == payload.workspace_id)
        .all()
    )

    table_names = extract_table_names(payload.query)

    datasets = db.query(Dataset).filter(
        Dataset.workspace_id == payload.workspace_id,
        Dataset.name.in_(table_names)
    ).all()

    name_map = {
    dataset.name: dataset.table_name
    for dataset in datasets
    }

    safe_query = replace_table_names(payload.query, name_map)

    return execute_query(safe_query, datasets)