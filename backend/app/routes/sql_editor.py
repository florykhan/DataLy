from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.dataset import Dataset
from app.models.workspace import Workspace
from app.schemas.sql_editor import SQLExecRequest, SQLExecResponse
from app.dependencies.auth import get_current_user
from app.services.duckdb_service import execute_query
from app.services.storage_service import get_data_lake
from app.services.sql_editor_service import replace_table_names
from app.pipeline import process_dataset

router = APIRouter()

@router.post("/execute", response_model=SQLExecResponse)
def execute_sql_query(
    payload: SQLExecRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
    ):

    workspace = db.query(Workspace).filter(
        Workspace.id == payload.workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found"
        )

    datasets = (
        db.query(Dataset)
        .filter(
            Dataset.workspace_id == payload.workspace_id,
            Dataset.user_id == current_user.id
        ).all()
    )

    if not datasets:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No datasets uploaded in this workspace. Upload a dataset before running SQL queries."
        )

    name_map = {dataset.name: dataset.table_name for dataset in datasets}
    safe_query = replace_table_names(payload.query, name_map)

    res = execute_query(safe_query, datasets)

    changed_ids = res.get("reprocessed_dataset_ids", [])

    if changed_ids:
        lake = get_data_lake()

        changed_datasets = db.query(Dataset).filter(
            Dataset.id.in_(changed_ids),
            Dataset.workspace_id == payload.workspace_id,
            Dataset.user_id == current_user.id
        ).all()

        for dataset in changed_datasets:
            raw_path = lake.raw_absolute(dataset.file_path)
            dataset.status = "processing"
            dataset.profile_json = None
            dataset.processed_path = None
            dataset.error_message = None
            dataset.completed_at = None
            dataset.file_size = raw_path.stat().st_size if raw_path.exists() else dataset.file_size

        db.commit()

        for dataset_id in changed_ids:
            background_tasks.add_task(process_dataset, dataset_id)

    return res
