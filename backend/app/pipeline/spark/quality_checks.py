"""Deterministic data-quality checks and lightweight relationship detection.

Produces the optional ``data_quality``, ``warnings`` and
``inferred_relationships`` profile fields. Everything here is rule-based and
side-effect free — it never mutates the source data.
"""

from typing import Any

import pandas as pd

from app.pipeline.spark.schema_inference import (
    SEMANTIC_CONSTANT,
    SEMANTIC_EMPTY,
    SEMANTIC_ID,
    SEMANTIC_TEXT,
)

# Quality score penalties (points removed from a starting score of 100).
_PENALTY_MISSING = 30  # scaled by overall missing fraction
_PENALTY_DUPLICATES = 20  # scaled by duplicate fraction
_PENALTY_PER_EMPTY_COL = 8
_PENALTY_PER_CONSTANT_COL = 3

_CORRELATION_THRESHOLD = 0.75


def _check(name: str, status: str, detail: str) -> dict[str, str]:
    return {"name": name, "status": status, "detail": detail}


def build_data_quality(
    df: pd.DataFrame,
    columns: list[dict[str, Any]],
    duplicate_count: int,
    missing_values: dict[str, Any],
    outliers: dict[str, Any],
) -> tuple[dict[str, Any], list[str]]:
    """Return (data_quality, warnings).

    ``data_quality`` is a structured report; ``warnings`` is a flat list of
    human-readable strings derived from failing/warning checks.
    """
    n = len(df)
    col_count = len(columns)
    total_cells = n * col_count

    empty_columns = [c["name"] for c in columns if c.get("semantic_type") == SEMANTIC_EMPTY]
    constant_columns = [
        c["name"] for c in columns if c.get("semantic_type") == SEMANTIC_CONSTANT
    ]
    high_cardinality_columns = [
        c["name"]
        for c in columns
        if c.get("semantic_type") in (SEMANTIC_TEXT, SEMANTIC_ID)
    ]

    total_missing = sum(int(v.get("count", 0)) for v in missing_values.values())
    missing_pct = round(total_missing / total_cells * 100, 4) if total_cells else 0.0
    duplicate_pct = round(duplicate_count / n * 100, 4) if n else 0.0

    checks: list[dict[str, str]] = []
    warnings_out: list[str] = []

    # Missing values check.
    if total_missing == 0:
        checks.append(_check("missing_values", "pass", "No missing values detected"))
    else:
        status = "fail" if missing_pct > 20 else "warn"
        detail = f"{total_missing} missing cells ({missing_pct}% of all cells)"
        checks.append(_check("missing_values", status, detail))
        warnings_out.append(detail)

    # Duplicate rows check.
    if duplicate_count == 0:
        checks.append(_check("duplicate_rows", "pass", "No duplicate rows detected"))
    else:
        status = "fail" if duplicate_pct > 10 else "warn"
        detail = f"{duplicate_count} duplicate rows ({duplicate_pct}%)"
        checks.append(_check("duplicate_rows", status, detail))
        warnings_out.append(detail)

    # Empty columns check.
    if empty_columns:
        detail = f"Empty columns: {', '.join(empty_columns)}"
        checks.append(_check("empty_columns", "fail", detail))
        warnings_out.append(detail)
    else:
        checks.append(_check("empty_columns", "pass", "No fully-empty columns"))

    # Constant columns check.
    if constant_columns:
        detail = f"Constant columns (single value): {', '.join(constant_columns)}"
        checks.append(_check("constant_columns", "warn", detail))
        warnings_out.append(detail)
    else:
        checks.append(_check("constant_columns", "pass", "No constant columns"))

    # Outliers check.
    if outliers:
        detail = f"Outliers detected in: {', '.join(outliers.keys())}"
        checks.append(_check("outliers", "warn", detail))
        warnings_out.append(detail)
    else:
        checks.append(_check("outliers", "pass", "No significant numeric outliers"))

    # Compute a simple 0-100 quality score.
    score = 100.0
    score -= _PENALTY_MISSING * (total_missing / total_cells if total_cells else 0)
    score -= _PENALTY_DUPLICATES * (duplicate_count / n if n else 0)
    score -= _PENALTY_PER_EMPTY_COL * len(empty_columns)
    score -= _PENALTY_PER_CONSTANT_COL * len(constant_columns)
    score = max(0, min(100, round(score, 1)))

    data_quality = {
        "score": score,
        "row_count": n,
        "column_count": col_count,
        "duplicate_rows": duplicate_count,
        "duplicate_pct": duplicate_pct,
        "total_missing_cells": total_missing,
        "missing_pct": missing_pct,
        "columns_with_missing": len(missing_values),
        "empty_columns": empty_columns,
        "constant_columns": constant_columns,
        "high_cardinality_columns": high_cardinality_columns,
        "outlier_columns": list(outliers.keys()),
        "checks": checks,
    }
    return data_quality, warnings_out


def detect_relationships(
    df: pd.DataFrame, columns: list[dict[str, Any]]
) -> list[dict[str, Any]]:
    """Heuristic relationships: candidate keys and strong numeric correlations."""
    relationships: list[dict[str, Any]] = []

    for col in columns:
        if col.get("semantic_type") == SEMANTIC_ID:
            relationships.append(
                {
                    "type": "candidate_key",
                    "columns": [col["name"]],
                    "detail": "Unique per row — possible identifier / primary key",
                }
            )

    numeric = df.select_dtypes(include=["number"])
    if numeric.shape[1] >= 2:
        try:
            corr = numeric.corr(numeric_only=True)
        except Exception:
            corr = None
        if corr is not None:
            seen: set[frozenset[str]] = set()
            cols = list(corr.columns)
            for i, a in enumerate(cols):
                for b in cols[i + 1 :]:
                    value = corr.loc[a, b]
                    if pd.isna(value):
                        continue
                    if abs(float(value)) >= _CORRELATION_THRESHOLD:
                        key = frozenset((str(a), str(b)))
                        if key in seen:
                            continue
                        seen.add(key)
                        relationships.append(
                            {
                                "type": "correlation",
                                "columns": [str(a), str(b)],
                                "value": round(float(value), 4),
                                "detail": f"Strong correlation ({round(float(value), 2)})",
                            }
                        )
    return relationships
