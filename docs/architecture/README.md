# DataLy architecture

## Platform diagram

See root [README.md](../../README.md) for the end-to-end pipeline sequence.

## Ingestion → analytics path

1. **Ingestion** — FastAPI multipart upload
2. **Landing zone** — `data_lake/raw/`
3. **Catalog** — PostgreSQL `datasets` + `jobs`
4. **Streaming** — Kafka topic `dataset.uploaded` (local); Kinesis later on AWS
5. **Batch** — PySpark profiling → `data_lake/processed/`
6. **Serving** — REST profile/charts endpoints
7. **Presentation** — Next.js (Server + Client Components)
8. **AI** — Summary from profile metadata only

## Streaming: Kafka vs Kinesis

| Environment | Technology |
|-------------|------------|
| Local MVP | Apache Kafka in Docker Compose |
| AWS (future) | Amazon Kinesis (not enabled in MVP) |

Producer: `app/services/kafka_service.py`  
Consumer: `app/pipeline/workers/dataset_worker.py`

## Batch: Spark

Modules under `app/pipeline/spark/`. Entry: `profile_dataset.run_profile()`.

Falls back to pandas when `SPARK_ENABLED=false` or Spark JVM fails.

## Orchestration

| Phase | Tool |
|-------|------|
| MVP | `dataset_worker` (BackgroundTask or Kafka consumer) |
| Phase 2 | Airflow DAG in `pipeline/airflow/dags/` |

The API and worker **do not require Airflow** to be running.
