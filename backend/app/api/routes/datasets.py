# from datetime import datetime, timezone
# from pathlib import Path
# import uuid
# from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile, status
# from sqlalchemy.orm import Session

# from app.db.session import get_db
# from app.schemas.dataset import (
#     ChartRecommendation,
#     DatasetDetail,
#     DatasetProfile,
#     DatasetResponse,
#     DatasetSummary,
#     DatasetUploadResponse,
# )
# from app.services.dataset_service import DatasetService
# from backend.app.dependencies.auth import get_current_user
# from backend.app.models.dataset import Dataset
# from backend.app.models.user import User
# from backend.app.models.workspace import Workspace
# from backend.app.services.kafka_service import publish_dataset_uploaded
# from backend.app.services.storage_service import get_data_lake

# router = APIRouter()


# @router.post("/", response_model=DatasetUploadResponse, tags=["Datasets"])
# async def upload_dataset(
#         workspace_id: int,
#         file: UploadFile = File(...),
#         name: str | None = Form(default=None),
#         db: Session = Depends(get_db),
#         current_user: User = Depends(get_current_user)
#     ) -> DatasetUploadResponse:

#         workspace = db.query(Workspace).filter(
#             Workspace.id == workspace_id,
#             Workspace.owner_id == current_user.id
#         ).first()

#         if not workspace:
#             raise HTTPException(
#                 status_code=status.HTTP_404_NOT_FOUND,
#                 detail="Workspace not found"
#             )
        
#         original_filename = Path(file.filename or "").name

#         if not original_filename:
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail="Filename missing"
#             )

#         if Path(original_filename).suffix.lower() not in (".csv", ".json"):
#             raise HTTPException(
#                 status_code=status.HTTP_400_BAD_REQUEST,
#                 detail="Only CSV and JSON files are allowed"
#             )

#         dataset_id = str(uuid.uuid4())
#         lake = get_data_lake()
#         rel_path = lake.save_raw_upload(dataset_id, file.filename or "upload.csv", file.file)

#         name = (file.filename or "dataset").rsplit(".", 1)[0]
#         dataset = Dataset(
#             id=dataset_id,
#             workspace_id=workspace_id,
#             user_id=current_user.id,
#             name=name or Path(original_filename).stem,
#             original_filename=original_filename or "upload",
#             file_path=str(rel_path),
#             status="uploaded",
#             upload_time=datetime.now(timezone.utc),
#         )
        
#         try:
#             db.add(dataset)
#             db.commit()
#             db.refresh(dataset)
#         except Exception:
#             raise

#         published = publish_dataset_uploaded(dataset_id, rel_path, str(current_user.id))

#         return DatasetUploadResponse(
#             dataset_id=dataset_id,
#             filename=dataset.original_filename,
#             status=dataset.status,
#             file_path=rel_path,
#         )


# # @router.get("", response_model=list[DatasetSummary])
# # def list_datasets(db: Session = Depends(get_db)):
# #     return DatasetService.list_datasets(db)


# @router.get("/", response_model=list[DatasetResponse], tags=["Datasets"])
# def get_my_datasets(
#     workspace_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
#     ):
#     datasets = db.query(Dataset).filter(
#         Dataset.workspace_id == workspace_id,
#         Dataset.user_id == current_user.id
#     ).all()

#     return datasets


# # @router.get("/{dataset_id}", response_model=DatasetDetail)
# # def get_dataset(dataset_id: str, db: Session = Depends(get_db)):
# #     detail = DatasetService.get_dataset(db, dataset_id)
# #     if not detail:
# #         raise HTTPException(status_code=404, detail="Dataset not found")
# #     return detail


# @router.get("/{dataset_id}", response_model=DatasetDetail, tags=["Datasets"])
# def get_dataset(
#     workspace_id: int,
#     dataset_id: int,
#     db: Session = Depends(get_db),
#     current_user: User = Depends(get_current_user)
#     ):
#     dataset = db.query(Dataset).filter(
#         Dataset.id == dataset_id,
#         Dataset.workspace_id == workspace_id,
#         Dataset.user_id == current_user.id
#     ).first()

#     if not dataset:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Dataset not found"
#         )

#     return dataset


# @router.get("/{dataset_id}/profile", response_model=DatasetProfile, tags=["Datasets"])
# def get_dataset_profile(dataset_id: str, db: Session = Depends(get_db)):
#     profile = DatasetService.get_profile(db, dataset_id)
#     if not profile:
#         raise HTTPException(status_code=404, detail="Profile not found or not ready")
#     return profile


# @router.get("/{dataset_id}/charts", response_model=list[ChartRecommendation], tags=["Datasets"])
# def get_dataset_charts(dataset_id: str, db: Session = Depends(get_db)):
#     charts = DatasetService.get_charts(db, dataset_id)
#     if charts is None:
#         raise HTTPException(status_code=404, detail="Dataset not found")
#     return charts
