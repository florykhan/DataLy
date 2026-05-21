import json
from datetime import datetime, timezone

from fastapi import BackgroundTasks, UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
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
from app.utils.helpers import new_dataset_id
from app.utils.logging import get_logger

logger = get_logger(__name__)


def _to_summary(d: Dataset) -> DatasetSummary:
    return DatasetSummary(
        id=d.id,
        name=d.name,
        owner_id=d.owner_id,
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
    def upload(
        db: Session,
        file: UploadFile,
        owner_id: str = "local-user",
        background_tasks: BackgroundTasks | None = None,
    ) -> DatasetUploadResponse:
        dataset_id = new_dataset_id()
        lake = get_data_lake()
        rel_path = lake.save_raw_upload(dataset_id, file.filename or "upload.csv", file.file)

        name = (file.filename or "dataset").rsplit(".", 1)[0]
        dataset = Dataset(
            id=dataset_id,
            owner_id=owner_id,
            name=name,
            original_filename=file.filename or "upload.csv",
            file_path=rel_path,
            status="uploaded",
            upload_time=datetime.now(timezone.utc),
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)

        published = publish_dataset_uploaded(dataset_id, rel_path, owner_id)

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

    @staticmethod
    def list_datasets(db: Session, owner_id: str | None = None) -> list[DatasetSummary]:
        q = db.query(Dataset).order_by(Dataset.upload_time.desc())
        if owner_id:
            q = q.filter(Dataset.owner_id == owner_id)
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
