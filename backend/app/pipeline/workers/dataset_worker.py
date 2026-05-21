"""
MVP processing worker — consumes dataset.uploaded events or runs inline.

Phase 2: Airflow DAG triggers the same profile step (see pipeline/airflow/dags/).
System runs without Airflow; this worker is the default orchestration path.
"""

import json
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.db import session as db_session
from app.models.dataset import Dataset
from app.models.job import Job
from app.pipeline.spark.profile_dataset import run_profile
from app.services.storage_service import get_data_lake
from app.utils.logging import get_logger

logger = get_logger(__name__)


def process_dataset(dataset_id: str, db: Session | None = None) -> None:
    """Run PySpark/pandas profile job and update PostgreSQL metadata."""
    own_session = db is None
    if own_session:
        db = db_session.SessionLocal()

    try:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            logger.error("Dataset %s not found", dataset_id)
            return

        job = Job(
            id=f"job-{dataset_id[:8]}-{int(datetime.now().timestamp())}",
            dataset_id=dataset_id,
            job_type="profile",
            status="running",
            started_at=datetime.now(timezone.utc),
        )
        db.add(job)

        dataset.status = "processing"
        db.commit()

        lake = get_data_lake()
        raw_path = lake.raw_absolute(dataset.file_path)
        profile_rel = lake.profile_relative(dataset_id)
        profile_abs = lake.profile_path(dataset_id)

        profile = run_profile(raw_path, profile_abs)

        dataset.status = "completed"
        dataset.row_count = profile["row_count"]
        dataset.column_count = profile["column_count"]
        dataset.processed_path = profile_rel
        dataset.profile_json = json.dumps(profile)
        dataset.completed_at = datetime.now(timezone.utc)
        dataset.error_message = None

        job.status = "succeeded"
        job.finished_at = datetime.now(timezone.utc)
        db.commit()
        logger.info("Completed processing for dataset %s", dataset_id)

    except Exception as exc:
        logger.exception("Processing failed for %s: %s", dataset_id, exc)
        if db:
            dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
            if dataset:
                dataset.status = "failed"
                dataset.error_message = str(exc)
            job = (
                db.query(Job)
                .filter(Job.dataset_id == dataset_id, Job.status == "running")
                .order_by(Job.created_at.desc())
                .first()
            )
            if job:
                job.status = "failed"
                job.error_message = str(exc)
                job.finished_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        if own_session and db:
            db.close()


def run_kafka_consumer() -> None:
    """Optional: long-running consumer for dataset.uploaded (requires Kafka)."""
    if not settings.KAFKA_ENABLED:
        logger.info("Kafka disabled; exiting consumer")
        return

    from kafka import KafkaConsumer

    consumer = KafkaConsumer(
        settings.KAFKA_TOPIC_DATASET_UPLOADED,
        bootstrap_servers=settings.KAFKA_BOOTSTRAP_SERVERS,
        value_deserializer=lambda m: json.loads(m.decode("utf-8")),
        group_id="dataly-dataset-worker",
        auto_offset_reset="earliest",
    )
    logger.info("Listening on topic %s", settings.KAFKA_TOPIC_DATASET_UPLOADED)
    for message in consumer:
        event = message.value
        process_dataset(event["dataset_id"])


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "consume":
        run_kafka_consumer()
    elif len(sys.argv) > 2:
        process_dataset(sys.argv[1])
    else:
        print("Usage: python -m app.pipeline.workers.dataset_worker <dataset_id>")
        print("       python -m app.pipeline.workers.dataset_worker consume")
