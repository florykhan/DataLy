"""
Dataset processing worker — the default orchestration path for DataLy.

Flow:  uploaded -> processing -> (profile.json written) -> completed | failed

It can run in three ways, all calling the same ``process_dataset``:
  * inline (FastAPI BackgroundTask) when INLINE_PROCESSING=true
  * Kafka consumer (``consume``) when KAFKA_ENABLED=true
  * Airflow PythonOperator (Phase 2, see pipeline/airflow/dags/)

Kafka and Airflow are optional; the system works without either.
"""

import json
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.config import settings
from app.db import session as db_session
from app.models.dataset import Dataset
from app.models.job import Job
from app.pipeline.spark.profile_dataset import run_profile
from app.services.storage_service import get_data_lake
from app.utils.logging import get_logger

logger = get_logger(__name__)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _new_job(dataset_id: str) -> Job:
    return Job(
        id=f"job-{dataset_id[:8]}-{int(_utcnow().timestamp())}",
        dataset_id=dataset_id,
        job_type="profile",
        status="queued",
        started_at=None,
    )


def _mark_failed(db: Session, dataset_id: str, job: Job | None, error: str) -> None:
    """Best-effort transition of dataset + job into a safe failed state."""
    try:
        db.rollback()
    except Exception:
        logger.exception("Rollback failed while handling error for %s", dataset_id)

    try:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if dataset:
            dataset.status = "failed"
            dataset.error_message = error[:1000]

        target_job = job
        if target_job is None:
            target_job = (
                db.query(Job)
                .filter(Job.dataset_id == dataset_id, Job.status.in_(("queued", "running")))
                .order_by(Job.created_at.desc())
                .first()
            )
        if target_job is not None:
            target_job.status = "failed"
            target_job.error_message = error[:1000]
            target_job.finished_at = _utcnow()
        db.commit()
        logger.info("Dataset %s marked as failed", dataset_id)
    except Exception:
        logger.exception("Could not persist failed state for %s", dataset_id)
        db.rollback()


def process_dataset(dataset_id: str, db: Session | None = None) -> bool:
    """Run the profile job for a dataset and update PostgreSQL metadata.

    Returns True on success, False on (handled) failure. Manages its own DB
    session unless one is injected (e.g. by tests).
    """
    own_session = db is None
    if own_session:
        db = db_session.SessionLocal()

    job: Job | None = None
    try:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            logger.error("Dataset %s not found; skipping", dataset_id)
            return False

        logger.info("Starting profile job for dataset %s (%s)", dataset_id, dataset.original_filename)

        # queued -> running, dataset -> processing
        job = _new_job(dataset_id)
        job.status = "running"
        job.started_at = _utcnow()
        db.add(job)
        dataset.status = "processing"
        db.commit()
        logger.info("Dataset %s status: processing", dataset_id)

        lake = get_data_lake()
        raw_path = lake.raw_absolute(dataset.file_path)
        profile_rel = lake.profile_relative(dataset_id)
        profile_abs = lake.profile_path(dataset_id)

        logger.info("Profiling %s -> %s", raw_path, profile_abs)
        profile = run_profile(raw_path, profile_abs)

        # processing -> completed
        dataset.status = "completed"
        dataset.row_count = profile["row_count"]
        dataset.column_count = profile["column_count"]
        dataset.processed_path = profile_rel
        dataset.profile_json = json.dumps(profile, default=str)
        dataset.completed_at = _utcnow()
        dataset.error_message = None

        job.status = "succeeded"
        job.finished_at = _utcnow()
        db.commit()
        logger.info(
            "Completed dataset %s (rows=%s, cols=%s, engine=%s)",
            dataset_id,
            profile.get("row_count"),
            profile.get("column_count"),
            profile.get("engine"),
        )
        return True

    except Exception as exc:
        logger.exception("Processing failed for %s: %s", dataset_id, exc)
        _mark_failed(db, dataset_id, job, str(exc))
        return False
    finally:
        if own_session:
            db.close()


def extract_dataset_id(event: Any) -> str | None:
    """Validate a dataset.uploaded event and return its dataset_id.

    Returns None for malformed events so the consumer can skip them safely.
    """
    if not isinstance(event, dict):
        logger.warning("Ignoring malformed event (not an object): %r", event)
        return None
    dataset_id = event.get("dataset_id")
    if not isinstance(dataset_id, str) or not dataset_id.strip():
        logger.warning("Ignoring event with missing/invalid dataset_id: %r", event)
        return None
    return dataset_id


def run_kafka_consumer() -> None:
    if not settings.KAFKA_ENABLED:
        logger.info("KAFKA_ENABLED=false; consumer not started")
        return

    from kafka import KafkaConsumer

    def _deserialize(raw: bytes) -> Any:
        try:
            return json.loads(raw.decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            logger.warning("Skipping undecodable Kafka message: %s", exc)
            return None

    consumer = KafkaConsumer(
        settings.KAFKA_TOPIC_DATASET_UPLOADED,
        bootstrap_servers=settings.KAFKA_BOOTSTRAP_SERVERS,
        value_deserializer=_deserialize,
        group_id="dataly-dataset-worker",
        auto_offset_reset="earliest",
        enable_auto_commit=True,
    )
    logger.info(
        "Kafka consumer listening on topic '%s' (servers=%s)",
        settings.KAFKA_TOPIC_DATASET_UPLOADED,
        settings.KAFKA_BOOTSTRAP_SERVERS,
    )
    try:
        for message in consumer:
            event = message.value
            logger.info("Received event at offset %s: %r", message.offset, event)
            dataset_id = extract_dataset_id(event)
            if dataset_id is None:
                continue
            try:
                process_dataset(dataset_id)
            except Exception:
                # process_dataset already handles its own failures; guard the
                # loop so one bad event can never kill the consumer.
                logger.exception("Unexpected error processing event for %s", dataset_id)
    finally:
        consumer.close()
        logger.info("Kafka consumer stopped")


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "consume":
        run_kafka_consumer()
    elif len(sys.argv) > 1:
        process_dataset(sys.argv[1])
    else:
        print("Usage: python -m app.pipeline.workers.dataset_worker <dataset_id>")
        print("       python -m app.pipeline.workers.dataset_worker consume")
