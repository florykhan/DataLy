# DataLy Backend

FastAPI application with layered architecture: API → services → storage / DB / pipeline / jobs / AI.

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Layout

See README files in each `app/` subpackage (`api/`, `services/`, `pipeline/`, etc.).

## Tests

```bash
pytest
```
