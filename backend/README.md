# DataLy Backend — Data Platform

FastAPI ingestion API, PostgreSQL metadata catalog, local data lake, Kafka events, and PySpark batch profiling.

## Architecture

```mermaid
flowchart TB
  subgraph ingest [Ingestion]
    FE[Next.js Frontend]
    API[FastAPI /api]
  end
  subgraph storage [Storage]
    LAKE[(data_lake/)]
    PG[(PostgreSQL)]
  end
  subgraph stream [Event streaming - optional locally]
    K{{Kafka dataset.uploaded}}
  end
  subgraph batch [Batch processing]
    W[dataset_worker]
    SP[PySpark / pandas profile]
  end
  subgraph orch [Phase 2]
    AF[Airflow DAG]
  end
  FE --> API
  API --> LAKE
  API --> PG
  API --> K
  K --> W
  W --> SP
  SP --> LAKE
  SP --> PG
  AF -.-> SP
```

### Pipeline flow (MVP)

1. `POST /api/datasets/upload` — receive CSV
2. Save to `data_lake/raw/{dataset_id}/file.csv`
3. Insert dataset row in Postgres (`status=uploaded`)
4. Publish `dataset.uploaded` to Kafka (best-effort; skips if broker down)
5. **Worker** (inline BackgroundTask or Kafka consumer) sets `processing`
6. **PySpark** (or pandas fallback) profiles CSV → `data_lake/processed/{dataset_id}/profile.json`
7. Update Postgres: `row_count`, `column_count`, `processed_path`, `status=completed`
8. `GET /api/datasets/{id}/profile` — return profile for dashboards
9. **AI summary** — metadata-only context (no full CSV to LLM)

### MVP vs Phase 2

| Component | MVP | Phase 2 |
|-----------|-----|---------|
| FastAPI upload + metadata | Yes | Auth, multi-tenant |
| Local `data_lake/` | Yes | S3 / Azure Blob |
| PostgreSQL | Yes | Managed RDS / Azure DB |
| Kafka (Docker) | Optional | Amazon **Kinesis** (cloud equivalent) |
| Inline / simple worker | Yes | Dedicated worker pool |
| PySpark `local[*]` + pandas fallback | Yes | Spark cluster / EMR |
| Airflow DAG | Skeleton only | Production orchestration |
| AI LLM summary | Placeholder | OpenAI / Azure OpenAI |
| `data_lake/curated/` | Empty | Transformed tables |

**Amazon Kinesis** is documented as the future managed streaming option — **not used in MVP** (paid AWS).

## Folder layout

```
backend/app/
  api/routes/       datasets, jobs, health
  core/             config
  db/               SQLAlchemy session
  models/           dataset, job, user
  schemas/          Pydantic API models
  services/         dataset, job, storage, kafka, ai_summary
  pipeline/
    spark/          profile_dataset, stats, charts
    workers/        dataset_worker (MVP orchestration)
    airflow/dags/   Phase 2 DAG skeleton
  storage/          local_data_lake.py
  utils/
```

## Run locally

### Minimal (no Kafka)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Postgres
docker compose up -d db
python -m app.db.create_tables

# API
uvicorn app.main:app --reload --port 8000
```

Set in `.env`:

```
KAFKA_ENABLED=false
INLINE_PROCESSING=true
SPARK_ENABLED=false   # uses pandas fallback
DATA_LAKE_ROOT=../data_lake
```

### With Kafka

```bash
docker compose --profile kafka up -d db zookeeper kafka
# KAFKA_ENABLED=true, KAFKA_BOOTSTRAP_SERVERS=localhost:9092
docker compose --profile kafka up worker   # optional consumer
```

### Manual profile job

```bash
python -m app.pipeline.workers.dataset_worker <dataset_id>
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/datasets/upload` | Upload CSV |
| GET | `/api/datasets` | List datasets |
| GET | `/api/datasets/{id}` | Detail + profile + AI summary |
| GET | `/api/datasets/{id}/profile` | Profile JSON |
| GET | `/api/datasets/{id}/charts` | Chart recommendations |
| GET | `/api/jobs` | List jobs |
| GET | `/api/jobs/{id}` | Job detail |

OpenAPI: http://localhost:8000/docs

## Frontend integration

Next.js calls `NEXT_PUBLIC_API_BASE_URL` (e.g. `http://localhost:8000/api`):

- Upload → `POST /datasets/upload`
- Library → `GET /datasets`
- Dashboard → `GET /datasets/{id}`, `/profile`, `/charts`

## Tests

```bash
pytest
```
