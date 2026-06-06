"""End-to-end profile generation from a sample CSV (pandas engine)."""

import json

import pytest

from app.pipeline.spark.profile_dataset import run_profile

LEGACY_FIELDS = [
    "row_count",
    "column_count",
    "columns",
    "summary_stats",
    "categorical_summaries",
    "missing_values",
    "preview",
    "chart_recommendations",
    "engine",
]

ADDITIVE_FIELDS = [
    "data_quality",
    "cleaning_suggestions",
    "duplicate_count",
    "inferred_relationships",
    "warnings",
]


@pytest.fixture
def sample_csv(tmp_path):
    csv = tmp_path / "sales.csv"
    csv.write_text(
        "date,region,amount,qty,flag\n"
        "2024-01-01,West,100.5,3,yes\n"
        "2024-01-02,East,200.0,5,no\n"
        "2024-01-03,West,150.0,4,yes\n"
        "2024-01-04,East,,2,no\n"  # missing amount
        "2024-01-04,East,,2,no\n",  # duplicate row + missing
        encoding="utf-8",
    )
    return csv


def test_profile_has_all_legacy_and_additive_fields(sample_csv, tmp_path):
    out = tmp_path / "out" / "profile.json"
    profile = run_profile(sample_csv, out)

    for field in LEGACY_FIELDS:
        assert field in profile, f"missing legacy field {field}"
    for field in ADDITIVE_FIELDS:
        assert field in profile, f"missing additive field {field}"

    assert profile["row_count"] == 5
    assert profile["column_count"] == 5
    assert profile["engine"] == "pandas"


def test_profile_json_is_written_and_valid(sample_csv, tmp_path):
    out = tmp_path / "out" / "profile.json"
    run_profile(sample_csv, out)

    assert out.exists()
    # Must be strictly valid JSON (no NaN/Infinity tokens).
    data = json.loads(out.read_text(encoding="utf-8"))
    assert data["row_count"] == 5


def test_detects_duplicates_and_missing(sample_csv, tmp_path):
    profile = run_profile(sample_csv, tmp_path / "profile.json")
    assert profile["duplicate_count"] == 1
    assert "amount" in profile["missing_values"]
    assert profile["data_quality"]["score"] <= 100


def test_chart_recommendations_present(sample_csv, tmp_path):
    profile = run_profile(sample_csv, tmp_path / "profile.json")
    recs = profile["chart_recommendations"]
    assert len(recs) >= 1
    # Every rec must carry the legacy contract keys AND the rich keys.
    for rec in recs:
        assert "chart_type" in rec and "reason" in rec
        assert "type" in rec and "title" in rec and "priority" in rec


def test_empty_dataframe_safe(tmp_path):
    csv = tmp_path / "empty.csv"
    csv.write_text("a,b\n", encoding="utf-8")
    profile = run_profile(csv, tmp_path / "profile.json")
    assert profile["row_count"] == 0
    assert profile["chart_recommendations"] == []
