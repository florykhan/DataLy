import json
import os
import re

from sqlalchemy.orm import Session

from app.models.dataset import Dataset
from app.pipeline.workers.dataset_worker import process_dataset
from app.schemas.dataset import (
    ChartRecommendation,
    ColumnInfo,
    DatasetDetail,
    DatasetProfile,
    DatasetSummary,
    DatasetUploadResponse,
)
from app.services.ai_summary_service import generate_summary_from_json
from app.services.kafka_service import publish_dataset_uploaded
from app.services.storage_service import get_data_lake
# from app.utils.helpers import new_dataset_id
from app.utils.logging import get_logger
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

logger = get_logger(__name__)


def _to_summary(d: Dataset) -> DatasetSummary:
    return DatasetSummary(
        id=d.id,
        name=d.name,
        workspace_id=d.workspace_id,
        user_id=d.user_id,
        original_filename=d.original_filename,
        status=d.status,
        row_count=d.row_count,
        column_count=d.column_count,
        upload_time=d.upload_time,
        completed_at=d.completed_at,
    )


def _load_profile(d: Dataset) -> DatasetProfile | None:
    if not d.profile_json:
        return None
    data = json.loads(d.profile_json)
    return DatasetProfile(
        dataset_id=d.id,
        row_count=data["row_count"],
        column_count=data["column_count"],
        columns=[ColumnInfo(**c) for c in data.get("columns", [])],
        summary_stats=data.get("summary_stats", {}),
        categorical_summaries=data.get("categorical_summaries", {}),
        missing_values=data.get("missing_values", {}),
        preview=data.get("preview", []),
        chart_recommendations=[
            ChartRecommendation(**c) for c in data.get("chart_recommendations", [])
        ],
        processed_path=d.processed_path,
    )


class DatasetService:
    @staticmethod
    # def upload(
    #     workspace_id: int,
    #     file: UploadFile = File(...),
    #     name: str | None = Form(default=None),
    #     db: Session = Depends(get_db),
    #     current_user: User = Depends(get_current_user)
    # ) -> DatasetUploadResponse:

    #     workspace = db.query(Workspace).filter(
    #         Workspace.id == workspace_id,
    #         Workspace.owner_id == current_user.id
    #     ).first()

    #     if not workspace:
    #         raise HTTPException(
    #             status_code=status.HTTP_404_NOT_FOUND,
    #             detail="Workspace not found"
    #         )
        
    #     original_filename = Path(file.filename or "").name

    #     if not original_filename:
    #         raise HTTPException(
    #             status_code=status.HTTP_400_BAD_REQUEST,
    #             detail="Filename missing"
    #         )

    #     if Path(original_filename).suffix.lower() not in (".csv", ".json"):
    #         raise HTTPException(
    #             status_code=status.HTTP_400_BAD_REQUEST,
    #             detail="Only CSV and JSON files are allowed"
    #         )

    #     dataset_id = str(uuid.uuid4())
    #     lake = get_data_lake()
    #     rel_path = lake.save_raw_upload(dataset_id, file.filename or "upload.csv", file.file)

    #     name = (file.filename or "dataset").rsplit(".", 1)[0]
    #     dataset = Dataset(
    #         id=dataset_id,
    #         workspace_id=workspace_id,
    #         user_id=current_user.id,
    #         name=name or Path(original_filename).stem,
    #         original_filename=original_filename or "upload",
    #         file_path=str(rel_path),
    #         status="uploaded",
    #         upload_time=datetime.now(timezone.utc),
    #     )
        
    #     try:
    #         db.add(dataset)
    #         db.commit()
    #         db.refresh(dataset)
    #     except Exception:
    #         raise

    #     published = publish_dataset_uploaded(dataset_id, rel_path, str(current_user.id))

    #     return DatasetUploadResponse(
    #         dataset_id=dataset_id,
    #         filename=dataset.original_filename,
    #         status=dataset.status,
    #         file_path=rel_path,
    #     )

    @staticmethod
    def list_datasets(db: Session, owner_id: str | None = None) -> list[DatasetSummary]:
        q = db.query(Dataset).order_by(Dataset.upload_time.desc())
        if owner_id:
            q = q.filter(Dataset.user_id == owner_id)
        return [_to_summary(d) for d in q.all()]

    @staticmethod
    def get_dataset(db: Session, dataset_id: str) -> DatasetDetail | None:
        d = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not d:
            return None
        profile = _load_profile(d)
        ai_summary = None
        if d.status == "completed" and d.profile_json:
            ai_summary = generate_summary_from_json(d.profile_json)
        return DatasetDetail(
            **_to_summary(d).model_dump(),
            file_path=d.file_path,
            processed_path=d.processed_path,
            profile=profile,
            ai_summary=ai_summary,
        )

    @staticmethod
    def get_profile(db: Session, dataset_id: str) -> DatasetProfile | None:
        d = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not d:
            return None
        return _load_profile(d)

    @staticmethod
    def get_charts(db: Session, dataset_id: str) -> list[ChartRecommendation]:
        profile = DatasetService.get_profile(db, dataset_id)
        if not profile:
            return []
        return profile.chart_recommendations
    
    @staticmethod
    def make_safe_tablename(dataset_name: str, dataset_id: int):
        name_wo_ext = os.path.splitext(dataset_name)[0]
        safe_name = re.sub(r"[^a-zA-Z0-9_]", "_", name_wo_ext).lower()
        safe_name = re.sub(r"_+", "_", safe_name).strip("_")

        if not safe_name:
            safe_name = "dataset"

        if safe_name[0].isdigit():
            safe_name = f"ds_{safe_name}"

        return f"{safe_name}_{dataset_id}"
