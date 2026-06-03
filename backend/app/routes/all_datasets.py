from fastapi import APIRouter, Depends, HTTPException, status, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.schemas.dataset import DatasetDetail, DatasetResponse
from app.db.session import get_db
from app.models.dataset import Dataset
from app.dependencies.auth import get_current_user
from app.models.user import User

router = APIRouter()

@router.get("/", response_model=list[DatasetResponse], tags=["Datasets"])
def get_all_datasets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
    datasets = db.query(Dataset).filter(
        Dataset.user_id == current_user.id
    ).all()

    return datasets


@router.get("/{dataset_id}", response_model=DatasetDetail, tags=["Datasets"])
def get_dataset(
    dataset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found"
        )

    return dataset