# DataLy

DataLy is a Databricks-style data analytics platform. Users upload CSV files via the web app; the backend stores raw files, runs a Python profiling pipeline, and persists dataset metadata for dashboard display.

## MVP flow

1. User uploads a CSV from the web app.
2. Backend receives the file via API.
3. Raw file is stored (local filesystem now; Azure Blob Storage later).
4. Python pipeline profiles the dataset (`backend/app/pipeline/`).
5. Metadata, column types, missing values, summary stats, and chart recommendations are saved (PostgreSQL).
6. Frontend dashboard shows preview, columns, stats, recommended charts, and (later) AI explanations.

## Repository layout

```
DataLy/
├── backend/          # FastAPI API, DB, storage, pipeline, jobs, AI hooks
├── frontend/         # Next.js App Router + TypeScript + Tailwind (API consumer only)
├── data/             # Local dev storage (uploads, processed, samples)
├── docs/             # Architecture, API, planning notes
├── infra/            # Docker and Azure deployment assets
├── scripts/          # Dev and ops helper scripts
└── docker-compose.yml
```

## Architecture (high level)

```mermaid
flowchart LR
  subgraph client [Frontend]
    UI[React Dashboard]
  end
  subgraph api [Backend API]
    Routes[FastAPI Routes]
    Svc[Services]
    Routes --> Svc
  end
  subgraph processing [Processing]
    Jobs[Jobs / Queue]
    Pipe[Pipeline Profiler]
    AI[AI Module]
    Jobs --> Pipe
    Pipe --> AI
  end
  subgraph data [Data layer]
    Store[Storage]
    DB[(PostgreSQL)]
    Cache[(Redis - future)]
  end
  UI -->|HTTP| Routes
  Svc --> Store
  Svc --> DB
  Svc --> Jobs
  Pipe --> Store
  Pipe --> DB
```

**Separation of concerns**

| Layer | Location | Responsibility |
|-------|----------|----------------|
| API routes | `backend/app/api/` | HTTP, validation, auth (future) |
| Schemas | `backend/app/schemas/` | Request/response Pydantic models |
| Services | `backend/app/services/` | Business logic orchestration |
| Models | `backend/app/models/` | SQLAlchemy ORM entities |
| DB | `backend/app/db/` | Engine, sessions, migrations |
| Storage | `backend/app/storage/` | Raw/processed file I/O |
| Pipeline | `backend/app/pipeline/` | CSV profiling, stats, chart hints |
| Jobs | `backend/app/jobs/` | Async work (Redis/Celery later) |
| AI | `backend/app/ai/` | LLM explanations and chat (later) |
| Frontend | `frontend/src/` | UI only; no dataset processing |

The frontend **never** profiles CSVs locally. It calls API endpoints and renders processed results.

## Team ownership (suggested)

| Developer | Areas |
|-----------|--------|
| **Developer 1** | `pipeline/`, `ai/`, chart recommendation logic, frontend dashboard |
| **Developer 2** | `api/`, `services/`, `db/`, `storage/`, `jobs/`, Docker, Azure, auth, uploads |

## Quick start (skeleton)

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
npm install
cp .env.example .env.local
npm run dev
# http://localhost:3000

# Full stack (when Docker is configured)
docker compose up --build
```

## Environment

- Backend: `backend/.env.example`
- Frontend: `frontend/.env.example`
- Root: `.env.example` (compose / shared defaults)

## Docs

- [Architecture](docs/architecture/README.md)
- [API conventions](docs/api/README.md)
- [Planning](docs/planning/README.md)

## Status

This repository is an **initial skeleton**: folder structure, placeholders, and wiring—not full MVP functionality.
