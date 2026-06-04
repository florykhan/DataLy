from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, File, Form, UploadFile
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from pathlib import Path
import uuid

from app.schemas.dataset import (
    ChartRecommendation,
    DatasetDetail,
    DatasetProfile,
    DatasetResponse,
    DatasetSummary,
    DatasetUploadResponse,
    DatasetCreate,
    DatasetResponse
)
from app.services.kafka_service import publish_dataset_uploaded
from app.services.dataset_service import DatasetService as DS
from app.services.storage_service import get_data_lake
from app.dependencies.auth import get_current_user
from app.models.workspace import Workspace
from app.models.dataset import Dataset
from app.db.session import get_db
from app.models.user import User
from app.config import settings
from app.pipeline import process_dataset

router = APIRouter()
DATASET_PATH = Path("../storage/datasets")



@router.post("/", response_model=DatasetUploadResponse, tags=["Datasets"])
async def upload_dataset(
        workspace_id: int,
        background_tasks: BackgroundTasks,
        file: UploadFile = File(...),
        name: str | None = Form(default=None),
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user),
    ) -> DatasetUploadResponse:

        workspace = db.query(Workspace).filter(
            Workspace.id == workspace_id,
            Workspace.owner_id == current_user.id
        ).first()

        if not workspace:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace not found"
            )
        
        original_filename = Path(file.filename or "").name

        if not original_filename:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Filename missing"
            )

        if Path(original_filename).suffix.lower() not in (".csv", ".json"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only CSV and JSON files are allowed"
            )

        dataset_id = str(uuid.uuid4().hex)
        lake = get_data_lake()
        rel_path = lake.save_raw_upload(dataset_id, file.filename or "upload.csv", file.file)

        name = (file.filename or "dataset").rsplit(".", 1)[0]
        table_name = DS.make_safe_tablename(name, dataset_id)

        dataset = Dataset(
            id=dataset_id,
            workspace_id=workspace_id,
            user_id=current_user.id,
            name=name or Path(original_filename).stem,
            table_name=table_name,
            original_filename=original_filename or "upload",
            file_path=str(rel_path),
            status="uploaded",
            upload_time=datetime.now(timezone.utc),
        )
        
        try:
            db.add(dataset)
            db.commit()
            db.refresh(dataset)
        except Exception:
            raise

        published = publish_dataset_uploaded(dataset_id, rel_path, str(current_user.id))

        if settings.INLINE_PROCESSING and background_tasks is not None:
            background_tasks.add_task(process_dataset, dataset_id)
        elif not published and background_tasks is not None:
            background_tasks.add_task(process_dataset, dataset_id)

        return DatasetUploadResponse(
            dataset_id=dataset_id,
            filename=dataset.original_filename,
            status=dataset.status,
            file_path=rel_path,
        )



@router.get("/", response_model=list[DatasetResponse], tags=["Datasets"])
def get_my_datasets(
    workspace_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
    datasets = db.query(Dataset).filter(
        Dataset.workspace_id == workspace_id,
        Dataset.user_id == current_user.id
    ).all()

    return datasets

@router.get("/{dataset_id}/profile", response_model=DatasetProfile, tags=["Datasets"])
def get_dataset_profile(dataset_id: str, db: Session = Depends(get_db)):
    profile = DS.get_profile(db, dataset_id)
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found or not ready"
        )
    return profile


@router.get("/{dataset_id}/charts", response_model=list[ChartRecommendation], tags=["Datasets"])
def get_dataset_charts(dataset_id: str, db: Session = Depends(get_db)):
    charts = DS.get_charts(db, dataset_id)
    if charts is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found"
        )
    return charts


@router.delete("/{dataset_id}", tags=["Datasets"])
def delete_dataset(
    workspace_id: int,
    dataset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.workspace_id == workspace_id,
        Dataset.user_id == current_user.id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found"
        )
    
    db.delete(dataset)
    db.commit()

    return {"message": "Dataset deleted successfully"}

@router.patch("/{dataset_id}", tags=["Datasets"])
def rename_dataset(
    workspace_id: int,
    dataset_id: str,
    dataset_data: DatasetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.workspace_id == workspace_id,
        Dataset.user_id == current_user.id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found"
        )
    
    dataset.name = dataset_data.name
    dataset.table_name = DS.make_safe_tablename(dataset_data.name, dataset_id)

    db.commit()
    db.refresh(dataset)

    return dataset