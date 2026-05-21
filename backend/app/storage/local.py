"""
Local filesystem storage for development.
Paths relative to STORAGE_LOCAL_ROOT (e.g. data/uploads/).
"""

from pathlib import Path
from typing import BinaryIO

from app.storage.base import StorageBackend


class LocalStorageBackend(StorageBackend):
    def __init__(self, root: str):
        self.root = Path(root).resolve()

    def _upload_dir(self) -> Path:
        path = self.root / "uploads"
        path.mkdir(parents=True, exist_ok=True)
        return path

    def save_upload(self, dataset_id: str, filename: str, stream: BinaryIO) -> str:
        dest = self._upload_dir() / f"{dataset_id}_{filename}"
        dest.write_bytes(stream.read())
        return str(dest.relative_to(self.root))

    def read_file(self, path: str) -> bytes:
        return (self.root / path).read_bytes()

    def delete_file(self, path: str) -> None:
        (self.root / path).unlink(missing_ok=True)
