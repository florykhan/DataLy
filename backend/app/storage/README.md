# Storage

Abstract file I/O for raw uploads and processed artifacts.

- `base.py` — protocol / interface
- `local.py` — filesystem backend (dev)
- `azure_blob.py` — Azure Blob backend (future)

Switch via `STORAGE_BACKEND` in settings.
