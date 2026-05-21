from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.dataset import (
    ChartRecommendation,
    DatasetDetail,
    DatasetProfile,
    DatasetSummary,
    DatasetUploadResponse,
)
from app.services.dataset_service import DatasetService

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.post("/upload", response_model=DatasetUploadResponse)
async def upload_dataset(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    return DatasetService.upload(db, file, background_tasks=background_tasks)


@router.get("", response_model=list[DatasetSummary])
def list_datasets(db: Session = Depends(get_db)):
    return DatasetService.list_datasets(db)


@router.get("/{dataset_id}", response_model=DatasetDetail)
def get_dataset(dataset_id: str, db: Session = Depends(get_db)):
    detail = DatasetService.get_dataset(db, dataset_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return detail


@router.get("/{dataset_id}/profile", response_model=DatasetProfile)
def get_dataset_profile(dataset_id: str, db: Session = Depends(get_db)):
    profile = DatasetService.get_profile(db, dataset_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found or not ready")
    return profile


@router.get("/{dataset_id}/charts", response_model=list[ChartRecommendation])
def get_dataset_charts(dataset_id: str, db: Session = Depends(get_db)):
    charts = DatasetService.get_charts(db, dataset_id)
    if charts is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return charts
