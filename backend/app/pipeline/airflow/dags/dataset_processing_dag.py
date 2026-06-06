"""
Phase 2 — Airflow orchestration for dataset processing.

This DAG is OPTIONAL. DataLy runs fine without Airflow; the worker
(``app.pipeline.workers.dataset_worker.process_dataset``) is the default path.

Design rule: Airflow only *orchestrates* the existing pipeline code. It must
never re-implement profiling. ``run_profile_job`` simply calls the same
``process_dataset`` the worker uses, so there is a single source of truth.

Trigger with a dataset_id, e.g.:

    airflow dags trigger dataset_processing \
        --conf '{"dataset_id": "<uuid>"}'

DAG tasks:
    1. validate_input        — dataset row + raw file exist
    2. run_profile_job       — call process_dataset (writes profile.json + DB)
    3. verify_profile_output — profile.json exists and is non-empty
    4. mark_complete         — confirm dataset.status == completed
"""

from __future__ import annotations

import os
import sys
from datetime import datetime

# Ensure the backend app package is importable when Airflow parses this DAG.
# (.../backend/app/pipeline/airflow/dags/this_file -> add .../backend)
_BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)


def _get_dataset_id(**context) -> str:
    conf = (context.get("dag_run").conf if context.get("dag_run") else None) or {}
    dataset_id = conf.get("dataset_id") or (context.get("params") or {}).get("dataset_id")
    if not dataset_id:
        raise ValueError("dataset_id is required (pass via --conf '{\"dataset_id\": \"...\"}')")
    return str(dataset_id)


def validate_input(**context) -> str:
    from app.db import session as db_session
    from app.models.dataset import Dataset
    from app.services.storage_service import get_data_lake

    dataset_id = _get_dataset_id(**context)
    db = db_session.SessionLocal()
    try:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            raise ValueError(f"Dataset {dataset_id} not found")
        raw_path = get_data_lake().raw_absolute(dataset.file_path)
        if not raw_path.exists():
            raise FileNotFoundError(f"Raw file missing for {dataset_id}: {raw_path}")
    finally:
        db.close()
    return dataset_id


def run_profile_job(**context) -> str:
    """Reuse the worker's process_dataset — no duplicated profiling logic."""
    from app.pipeline.workers.dataset_worker import process_dataset

    dataset_id = _get_dataset_id(**context)
    ok = process_dataset(dataset_id)
    if not ok:
        raise RuntimeError(f"process_dataset failed for {dataset_id}")
    return dataset_id


def verify_profile_output(**context) -> str:
    from app.services.storage_service import get_data_lake

    dataset_id = _get_dataset_id(**context)
    profile_path = get_data_lake().profile_path(dataset_id)
    if not profile_path.exists() or profile_path.stat().st_size == 0:
        raise FileNotFoundError(f"profile.json missing/empty for {dataset_id}")
    return dataset_id


def mark_complete(**context) -> str:
    from app.db import session as db_session
    from app.models.dataset import Dataset

    dataset_id = _get_dataset_id(**context)
    db = db_session.SessionLocal()
    try:
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset or dataset.status != "completed":
            raise RuntimeError(
                f"Dataset {dataset_id} not in completed state "
                f"(status={getattr(dataset, 'status', None)})"
            )
    finally:
        db.close()
    return dataset_id


# Building the DAG object is guarded so importing this module without Airflow
# installed (e.g. during linting/tests) does not raise.
try:
    from airflow import DAG
    from airflow.operators.python import PythonOperator

    with DAG(
        dag_id="dataset_processing",
        description="Profile an uploaded dataset (orchestrates DataLy pipeline)",
        start_date=datetime(2025, 1, 1),
        schedule=None,
        catchup=False,
        tags=["dataly", "pipeline"],
        params={"dataset_id": ""},
    ) as dag:
        t_validate = PythonOperator(task_id="validate_input", python_callable=validate_input)
        t_profile = PythonOperator(task_id="run_profile_job", python_callable=run_profile_job)
        t_verify = PythonOperator(
            task_id="verify_profile_output", python_callable=verify_profile_output
        )
        t_complete = PythonOperator(task_id="mark_complete", python_callable=mark_complete)

        t_validate >> t_profile >> t_verify >> t_complete
except ImportError:  # pragma: no cover - Airflow optional
    dag = None
