from fastapi import APIRouter, Depends, HTTPException, status, File, Form, UploadFile
from sqlalchemy.orm import Session
from pathlib import Path
import csv
import uuid

from app.schemas.dataset import DatasetCreate, DatasetResponse
from app.db.session import get_db
from app.models.dataset import Dataset
from app.dependencies.auth import get_current_user
from app.models.workspace import Workspace
from app.models.user import User

router = APIRouter()
DATASET_PATH = Path("../storage/datasets")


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


@router.get("/{dataset_id}", tags=["Datasets"])
def get_dataset(
    workspace_id: int,
    dataset_id: int,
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

    return dataset

@router.post("/", tags=["Datasets"])
def upload_dataset(
    workspace_id: int,
    file: UploadFile = File(...),
    name: str | None = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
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
    
    folder = DATASET_PATH / str(current_user.id) / str(workspace_id)
    folder.mkdir(parents=True, exist_ok=True)

    saved_filename = f"{uuid.uuid4()}_{original_filename}"
    saved_path = folder / saved_filename

    dataset = Dataset(
        workspace_id=workspace_id,
        user_id=current_user.id,
        name=name or Path(original_filename).stem,
        original_filename=original_filename,
        file_path=str(saved_path),
        status="pending"
    )
    try:
        db.add(dataset)
        db.commit()
        db.refresh(dataset)
    except Exception:
        db.rollback()
        saved_path.unlink(missing_ok=True)
        raise

    return dataset

@router.delete("/{dataset_id}", tags=["Datasets"])
def delete_dataset(
    workspace_id: int,
    dataset_id: int,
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
    dataset_id: int,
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

    db.commit()
    db.refresh(dataset)

    return dataset