# DataLy Pipeline

The pipeline turns an uploaded CSV into a rich `profile.json` and keeps the
dataset/job metadata in PostgreSQL in sync. Everything here is deterministic
and rule-based — **no AI** is used for profiling, quality checks or chart
recommendations.

```
CSV uploaded
  → raw file stored        (data_lake/raw/{dataset_id}/file.csv)
  → worker triggered       (inline background task, Kafka, or Airflow)
  → Spark/pandas profiling (schema, stats, quality, cleaning, charts)
  → profile.json written   (data_lake/processed/{dataset_id}/profile.json)
  → dataset/job metadata updated in PostgreSQL
  → frontend reads results through the existing /api/datasets endpoints
```

## Layout

| Path | Role |
|------|------|
| `spark/profile_dataset.py` | Orchestrates a profile run; PySpark with automatic pandas fallback; safe JSON output |
| `spark/schema_inference.py` | Base dtype + semantic type inference (numeric / datetime / boolean / categorical / text / id / constant) |
| `spark/stats_calculator.py` | Numeric stats (+median/skew), categorical summaries, missing values, duplicates, IQR outliers |
| `spark/quality_checks.py` | `data_quality` report, `warnings`, `inferred_relationships` |
| `spark/cleaning_suggestions.py` | Deterministic `cleaning_suggestions` (never mutates raw data) |
| `spark/chart_recommender.py` | Rule-based chart recommendations |
| `workers/dataset_worker.py` | **Default orchestration** — `process_dataset()`, inline + Kafka consumer |
| `airflow/dags/dataset_processing_dag.py` | **Phase 2** — optional Airflow DAG that orchestrates the same code |

Kafka and Airflow are **optional**. The system runs end-to-end with neither.

## `profile.json` contract

Legacy fields (always present, consumed by the API/frontend — never removed or renamed):

`row_count`, `column_count`, `columns`, `summary_stats`,
`categorical_summaries`, `missing_values`, `preview`,
`chart_recommendations`, `engine`

Additive optional fields (safe to ignore by older consumers):

`data_quality`, `cleaning_suggestions`, `duplicate_count`,
`inferred_relationships`, `warnings`, `generated_at`

Each chart recommendation carries both the legacy keys (`chart_type`,
`x_column`, `y_column`, `reason`) **and** richer keys (`type`, `title`, `x`,
`y`, `columns`, `priority`). The API response schema only exposes the legacy
keys, so the contract is unchanged; the richer keys live in `profile.json`.

Each column carries the legacy keys (`name`, `dtype`, `missing_count`,
`missing_pct`) plus `unique_count`, `unique_pct`, `semantic_type`,
`sample_values`.

## Roles

- **Spark profiler** — reads the CSV, infers schema/semantics, computes stats,
  runs data-quality checks, derives cleaning suggestions and chart
  recommendations, and writes `profile.json`. Uses PySpark when
  `SPARK_ENABLED=true` (with bounded sampling into pandas for the rich logic)
  and falls back to pandas automatically on any Spark error.
- **Worker** (`process_dataset`) — the single source of truth for the
  `uploaded → processing → completed | failed` lifecycle. It creates a `Job`,
  runs the profiler, updates the `Dataset`/`Job` rows, and guarantees a safe
  failed state (with rollback) on any error.
- **Kafka** — optional event-driven trigger. The API publishes
  `dataset.uploaded`; the worker consumer validates each event and calls
  `process_dataset(dataset_id)`. Malformed events are logged and skipped.
- **Airflow** — optional Phase 2 orchestration. The DAG only sequences the
  existing pipeline code (`validate → run_profile_job → verify → mark_complete`)
  and never re-implements profiling.

## How `profile.json` is produced

`run_profile(raw_csv_path, output_json_path)` builds the profile dict, runs it
through a recursive JSON-safe converter (NaN/Inf → `null`, numpy/pandas scalars
and timestamps normalized) and writes it with `allow_nan=False` so the output
is always strictly valid JSON. The worker stores the same dict in
`Dataset.profile_json`; the API reads it back through the existing endpoints.

## Running the pipeline manually (no Kafka / no Airflow)

```bash
# Profile any CSV directly
python -m app.pipeline.spark.profile_dataset \
    --input  ../data_lake/raw/<dataset_id>/file.csv \
    --output ../data_lake/processed/<dataset_id>/profile.json

# Run the full worker step (updates the DB too) for an existing dataset row
python -m app.pipeline.workers.dataset_worker <dataset_id>
```

By default `INLINE_PROCESSING=true`, so a normal upload already triggers
`process_dataset` as a FastAPI background task — nothing else is required.

## Running the Kafka consumer (optional)

```bash
# Start Kafka locally
docker compose --profile kafka up -d zookeeper kafka

# In backend/.env
KAFKA_ENABLED=true
INLINE_PROCESSING=false   # let the consumer own processing

# Run the consumer
python -m app.pipeline.workers.dataset_worker consume
# or via compose:
docker compose --profile kafka up worker
```

The producer (`app/services/kafka_service.py`) publishes `dataset.uploaded` on
upload; the consumer validates the event and calls `process_dataset`.

## Triggering the Airflow DAG (optional, Phase 2)

```bash
# Make the DAG discoverable
export AIRFLOW__CORE__DAGS_FOLDER=$(pwd)/app/pipeline/airflow/dags

airflow dags trigger dataset_processing \
    --conf '{"dataset_id": "<dataset_id>"}'
```

The DAG tasks run `validate_input → run_profile_job → verify_profile_output →
mark_complete`. `run_profile_job` calls the same `process_dataset`, so there is
no duplicated profiling logic.

## Tests

Pipeline tests live in `backend/tests/pipeline/` and run without a database,
Kafka or Airflow (the worker test uses a mocked session):

```bash
python -m pytest tests/pipeline -q
```
