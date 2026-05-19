"""
Storage abstraction for raw and processed files.
"""

from abc import ABC, abstractmethod
from typing import BinaryIO


class StorageBackend(ABC):
    @abstractmethod
    def save_upload(self, dataset_id: str, filename: str, stream: BinaryIO) -> str:
        """Persist upload; return storage path or key."""
        ...

    @abstractmethod
    def read_file(self, path: str) -> bytes:
        ...

    @abstractmethod
    def delete_file(self, path: str) -> None:
        ...
