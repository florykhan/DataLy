# DataLy

DataLy is a **Databricks-inspired** data analytics platform: upload datasets, run a modern batch pipeline, store results in a local data lake, and serve analytics through a FastAPI backend and Next.js dashboard.

## MVP data pipeline flow

```mermaid
sequenceDiagram
  participant UI as Next.js
  participant API as FastAPI
  participant Lake as data_lake/
  participant PG as PostgreSQL
  participant K as Kafka
  participant W as Worker
  participant S as PySpark/pandas

  UI->>API: POST /api/datasets/upload
  API->>Lake: raw/{dataset_id}/file.csv
  API->>PG: metadata status=uploaded
  API->>K: dataset.uploaded event
  K->>W: consume (or inline BackgroundTask)
  W->>PG: status=processing
  W->>S: profile CSV
  S->>Lake: processed/{id}/profile.json
  W->>PG: status=completed
  UI->>API: GET /api/datasets/{id}/profile
  API->>UI: schema, stats, charts, AI summary
```

### Steps (MVP)

1. User uploads CSV from the frontend.
2. FastAPI stores the file at `data_lake/raw/{dataset_id}/`.
3. Dataset metadata is saved in **PostgreSQL** (`uploaded` → `processing` → `completed`).
4. A **Kafka** event `dataset.uploaded` is published (optional locally; system still works without Kafka).
5. A **worker** runs batch profiling (inline or Kafka consumer).
6. **PySpark** profiles the file (pandas fallback if Spark is off) and writes `data_lake/processed/{dataset_id}/profile.json`.
7. API endpoints expose profile, charts, and metadata-only **AI summary**.
8. Next.js dashboard reads the API (no client-side CSV processing).

## Repository layout

```
DataLy/
├── backend/          # FastAPI, pipeline, auth, services
├── frontend/         # Next.js App Router + Tailwind
├── data_lake/        # Local raw / processed / curated zones
├── data/             # Legacy dev samples (optional)
├── docs/             # Architecture, API, planning notes
├── infra/            # Docker and deployment assets
├── scripts/          # Dev and ops helper scripts
└── docker-compose.yml
```

## Architecture overview

| Layer | Technology | MVP | Phase 2 |
|-------|------------|-----|---------|
| API | FastAPI | Upload, CRUD, profile | Auth, rate limits |
| Metadata | PostgreSQL | Datasets, jobs | Migrations, HA |
| Object store | `data_lake/` folders | Local free | S3 / Azure Blob |
| Streaming | **Kafka** (Docker) | Optional | **Amazon Kinesis** (cloud) |
| Batch | **PySpark** + pandas | `local[*]` | Spark cluster / EMR |
| Orchestration | Simple worker | Default | **Airflow** DAGs |
| AI | Metadata-only summary | Placeholder | LLM API |
| UI | Next.js | Mock + API-ready | Live API |

**Cost constraint:** No paid AWS/Azure services in MVP. Kinesis is documented only as Kafka’s cloud equivalent.

## Quick start

### Backend only (simplest)

```bash
docker compose up -d db
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env
python -m app.db.create_tables
uvicorn app.main:app --reload
# http://localhost:8000/docs
```

Use `KAFKA_ENABLED=false` and `INLINE_PROCESSING=true` in `.env`.

### Full stack (backend + frontend)

```bash
# Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip3 install -r requirements.txt
cp .env.example .env
python -m app.db.create_tables
docker compose up -d db
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev
# http://localhost:3000

# Or with Docker
docker compose up --build
```

### Backend + Kafka

```bash
docker compose --profile kafka up -d db zookeeper kafka backend
```

### Frontend

```bash
cd frontend && npm install && cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
npm run dev
# http://localhost:3000
```

## How Kafka, Spark, and Airflow fit

- **Kafka** — decouples upload from processing; publishes `dataset.uploaded`. If Kafka is down, inline processing still runs.
- **Spark** — batch engine for schema inference, stats, and chart hints; writes profile JSON to the lake.
- **Airflow** — Phase 2 scheduler for the same steps as the worker; not required to start the stack.

See [backend/README.md](backend/README.md) for API details and [docs/architecture/README.md](docs/architecture/README.md) for design notes.

## Frontend connection

The Next.js app under `frontend/` will call:

- `POST /api/datasets/upload`
- `GET /api/datasets`, `GET /api/datasets/{id}`
- `GET /api/datasets/{id}/profile`, `/charts`
- `GET /api/jobs`
- `POST /api/auth/register`, `POST /api/auth/login`

Set `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api`.

## Team split (suggested)

| Developer | Focus |
|-----------|--------|
| **Developer 1** | Spark pipeline, chart logic, AI summary, frontend dashboards |
| **Developer 2** | FastAPI, Postgres, Kafka, Docker, data lake, deployment |

## Status

**MVP implemented:** upload, local data lake, Postgres metadata, Kafka publish (optional), pandas/PySpark profiling, profile API, job records.

**Phase 2:** Airflow orchestration, Kinesis on AWS, cloud lake, production Spark, real LLM summaries.
