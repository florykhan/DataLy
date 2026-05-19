# API

HTTP layer only: route definitions, dependency injection, status codes.

- `v1/endpoints/` — versioned route modules (uploads, datasets, health).
- `v1/router.py` — aggregates routers for `/api/v1`.

Handlers should delegate to **services**, not call pipeline or storage directly.
