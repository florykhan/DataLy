"""Worker success path (mocked DB) and Kafka event validation."""

from types import SimpleNamespace
from unittest.mock import MagicMock

import app.pipeline.workers.dataset_worker as worker
from app.pipeline.workers.dataset_worker import extract_dataset_id, process_dataset


def _mock_db(dataset):
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = dataset
    return db


def test_process_dataset_success_path(monkeypatch):
    dataset = SimpleNamespace(
        id="ds-1",
        original_filename="x.csv",
        file_path="raw/ds-1/x.csv",
        status="uploaded",
        row_count=None,
        column_count=None,
        processed_path=None,
        profile_json=None,
        completed_at=None,
        error_message="prev",
    )

    lake = MagicMock()
    lake.raw_absolute.return_value = "/tmp/x.csv"
    lake.profile_relative.return_value = "processed/ds-1/profile.json"
    lake.profile_path.return_value = "/tmp/processed/ds-1/profile.json"

    monkeypatch.setattr(worker, "get_data_lake", lambda: lake)
    monkeypatch.setattr(
        worker,
        "run_profile",
        lambda raw, out: {"row_count": 3, "column_count": 2, "engine": "pandas"},
    )

    db = _mock_db(dataset)
    ok = process_dataset("ds-1", db=db)

    assert ok is True
    assert dataset.status == "completed"
    assert dataset.row_count == 3
    assert dataset.column_count == 2
    assert dataset.processed_path == "processed/ds-1/profile.json"
    assert dataset.error_message is None
    assert db.commit.called


def test_process_dataset_missing_dataset_returns_false():
    db = _mock_db(None)
    assert process_dataset("nope", db=db) is False


def test_process_dataset_failure_marks_failed(monkeypatch):
    dataset = SimpleNamespace(
        id="ds-2",
        original_filename="x.csv",
        file_path="raw/ds-2/x.csv",
        status="uploaded",
        error_message=None,
    )

    monkeypatch.setattr(worker, "get_data_lake", MagicMock())
    monkeypatch.setattr(
        worker,
        "run_profile",
        lambda raw, out: (_ for _ in ()).throw(RuntimeError("boom")),
    )

    db = _mock_db(dataset)
    ok = process_dataset("ds-2", db=db)

    assert ok is False
    assert dataset.status == "failed"
    assert "boom" in (dataset.error_message or "")


def test_extract_dataset_id_valid():
    assert extract_dataset_id({"dataset_id": "abc"}) == "abc"


def test_extract_dataset_id_malformed():
    assert extract_dataset_id(None) is None
    assert extract_dataset_id("not-a-dict") is None
    assert extract_dataset_id({}) is None
    assert extract_dataset_id({"dataset_id": ""}) is None
    assert extract_dataset_id({"dataset_id": 123}) is None
