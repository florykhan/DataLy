"""Cleaning suggestions, quality checks and schema inference tests."""

import pandas as pd

from app.pipeline.spark.cleaning_suggestions import build_cleaning_suggestions
from app.pipeline.spark.quality_checks import build_data_quality, detect_relationships
from app.pipeline.spark.schema_inference import (
    SEMANTIC_CONSTANT,
    SEMANTIC_DATETIME,
    SEMANTIC_NUMERIC,
    infer_columns_pandas,
)
from app.pipeline.spark.stats_calculator import (
    detect_outliers,
    duplicate_row_count,
    missing_values_pandas,
    numeric_stats_pandas,
)


def _frame():
    return pd.DataFrame(
        {
            "amount_text": ["10", "20", "30", "40", "50"],  # numeric-looking text
            "joined": ["2024-01-01", "2024-02-01", "2024-03-01", "2024-04-01", "2024-05-01"],
            "const": ["x", "x", "x", "x", "x"],  # constant
            "value": [1, 2, 2, 3, 1000],  # numeric with an outlier (not unique-per-row)
        }
    )


def test_semantic_inference():
    cols = {c["name"]: c for c in infer_columns_pandas(_frame())}
    assert cols["amount_text"]["semantic_type"] == SEMANTIC_NUMERIC
    assert cols["joined"]["semantic_type"] == SEMANTIC_DATETIME
    assert cols["const"]["semantic_type"] == SEMANTIC_CONSTANT
    assert cols["value"]["semantic_type"] == SEMANTIC_NUMERIC


def test_cleaning_suggestions_cover_expected_issues():
    df = _frame()
    columns = infer_columns_pandas(df)
    missing = missing_values_pandas(df)
    dups = duplicate_row_count(df)
    outliers = detect_outliers(df)
    numeric_stats = numeric_stats_pandas(df)

    suggestions = build_cleaning_suggestions(columns, missing, dups, outliers, numeric_stats)
    issues = {s["issue"] for s in suggestions}

    assert "numeric_as_text" in issues
    assert "date_as_text" in issues
    assert "constant_column" in issues
    # Every suggestion has the stable shape.
    for s in suggestions:
        assert {"column", "issue", "severity", "suggestion", "detail"}.issubset(s.keys())


def test_quality_report_and_warnings():
    df = pd.DataFrame({"a": [1, 1, 2, None], "b": ["x", "x", "y", "z"]})
    columns = infer_columns_pandas(df)
    missing = missing_values_pandas(df)
    dups = duplicate_row_count(df)
    outliers = detect_outliers(df)

    quality, warnings = build_data_quality(df, columns, dups, missing, outliers)
    assert 0 <= quality["score"] <= 100
    assert "checks" in quality
    assert isinstance(warnings, list)
    assert quality["total_missing_cells"] == 1


def test_relationship_detection_correlation():
    df = pd.DataFrame({"x": [1, 2, 3, 4, 5], "y": [2, 4, 6, 8, 10]})
    columns = infer_columns_pandas(df)
    rels = detect_relationships(df, columns)
    assert any(r["type"] == "correlation" for r in rels)
