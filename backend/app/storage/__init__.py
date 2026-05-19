from app.storage.base import StorageBackend
from app.storage.local import LocalStorageBackend

__all__ = ["StorageBackend", "LocalStorageBackend", "get_storage_backend"]


def get_storage_backend() -> StorageBackend:
    from app.core.config import settings

    if settings.STORAGE_BACKEND == "local":
        return LocalStorageBackend(settings.STORAGE_LOCAL_ROOT)
    # elif settings.STORAGE_BACKEND == "azure":
    #     from app.storage.azure_blob import AzureBlobStorage
    #     return AzureBlobStorage()
    raise ValueError(f"Unknown storage backend: {settings.STORAGE_BACKEND}")
