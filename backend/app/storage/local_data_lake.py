"""
Local data lake layout (MVP — free, no cloud):

  data_lake/raw/{dataset_id}/file.csv
  data_lake/processed/{dataset_id}/profile.json
  data_lake/curated/   (Phase 2 — transformed tables)
"""

from pathlib import Path
from typing import BinaryIO

from app.core.config import settings
from app.utils.file_utils import safe_filename


class LocalDataLake:
    def __init__(self, root: str | None = None):
        self.root = Path(root or settings.DATA_LAKE_ROOT).resolve()

    def raw_dir(self, dataset_id: str) -> Path:
        path = self.root / "raw" / dataset_id
        path.mkdir(parents=True, exist_ok=True)
        return path

    def processed_dir(self, dataset_id: str) -> Path:
        path = self.root / "processed" / dataset_id
        path.mkdir(parents=True, exist_ok=True)
        return path

    def save_raw_upload(
        self, dataset_id: str, original_filename: str, stream: BinaryIO
    ) -> str:
        """Returns relative path from data lake root."""
        filename = safe_filename(original_filename)
        dest = self.raw_dir(dataset_id) / filename
        dest.write_bytes(stream.read())
        return str(dest.relative_to(self.root))

    def raw_absolute(self, relative_path: str) -> Path:
        return self.root / relative_path

    def profile_path(self, dataset_id: str) -> Path:
        return self.processed_dir(dataset_id) / "profile.json"

    def profile_relative(self, dataset_id: str) -> str:
        return str(self.profile_path(dataset_id).relative_to(self.root))

    def read_text(self, relative_path: str) -> str:
        return (self.root / relative_path).read_text(encoding="utf-8")

    def write_text(self, relative_path: str, content: str) -> None:
        path = self.root / relative_path
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
