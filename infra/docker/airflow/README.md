# Apache Airflow (Phase 2)

Orchestration is **optional**. MVP uses `pipeline/workers/dataset_worker.py`.

DAG skeleton: `backend/app/pipeline/airflow/dags/dataset_processing_dag.py`

Enable later with Compose profile `airflow` (not included in default MVP compose).

```bash
# Phase 2 — not required for local MVP
docker compose --profile airflow up
```
