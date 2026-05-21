# Architecture

## Request flow (MVP)

1. **Upload** — `POST /api/v1/uploads` → `UploadService` → `storage` → enqueue job
2. **Profile** — `jobs/worker` → `pipeline/runner` → profile JSON
3. **Persist** — `DatasetService` saves metadata to PostgreSQL
4. **Dashboard** — `GET /api/v1/datasets/{id}` → frontend renders sections

## Future integrations

- **Azure Blob** — `storage/azure_blob.py`
- **Redis** — job queue between API and pipeline
- **AI** — `ai/analyzer.py` after profiling completes

See root [README.md](../../README.md) for the system diagram.
