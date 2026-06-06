"""Deterministic, rule-based cleaning suggestions.

These describe *recommended* actions only — the raw data is never mutated at
this stage. Each suggestion is a dict with a stable shape:

    {
      "column": <str | None>,     # None for table-level suggestions
      "issue": <machine code>,    # e.g. "missing_values"
      "severity": "low|medium|high",
      "suggestion": <human-readable action>,
      "detail": <context string>,
    }
"""

from typing import Any

from app.pipeline.spark.schema_inference import (
    DTYPE_STRING,
    SEMANTIC_CONSTANT,
    SEMANTIC_DATETIME,
    SEMANTIC_EMPTY,
    SEMANTIC_ID,
    SEMANTIC_NUMERIC,
    SEMANTIC_TEXT,
)
from app.pipeline.spark.stats_calculator import SKEW_THRESHOLD

# A column more than this fraction empty is "mostly empty".
_MOSTLY_EMPTY_PCT = 50.0


def _suggestion(
    column: str | None,
    issue: str,
    severity: str,
    suggestion: str,
    detail: str,
) -> dict[str, Any]:
    return {
        "column": column,
        "issue": issue,
        "severity": severity,
        "suggestion": suggestion,
        "detail": detail,
    }


def build_cleaning_suggestions(
    columns: list[dict[str, Any]],
    missing_values: dict[str, Any],
    duplicate_count: int,
    outliers: dict[str, Any],
    numeric_stats: dict[str, Any],
) -> list[dict[str, Any]]:
    suggestions: list[dict[str, Any]] = []

    # Table-level: duplicate rows.
    if duplicate_count > 0:
        suggestions.append(
            _suggestion(
                None,
                "duplicate_rows",
                "medium",
                "Drop or review duplicate rows",
                f"{duplicate_count} exact duplicate rows detected",
            )
        )

    for col in columns:
        name = col["name"]
        base = col.get("dtype")
        semantic = col.get("semantic_type")
        missing_pct = float(col.get("missing_pct", 0) or 0)

        # Fully empty column.
        if semantic == SEMANTIC_EMPTY:
            suggestions.append(
                _suggestion(
                    name,
                    "empty_column",
                    "high",
                    "Consider dropping this fully-empty column",
                    "Column contains no non-null values",
                )
            )
            continue

        # Mostly empty column.
        if missing_pct >= _MOSTLY_EMPTY_PCT:
            suggestions.append(
                _suggestion(
                    name,
                    "mostly_empty_column",
                    "high",
                    "Column is mostly empty — drop or backfill",
                    f"{missing_pct}% missing",
                )
            )
        # Some missing values.
        elif name in missing_values:
            info = missing_values[name]
            suggestions.append(
                _suggestion(
                    name,
                    "missing_values",
                    "medium" if missing_pct > 5 else "low",
                    "Impute or drop missing values",
                    f"{info.get('count')} missing ({info.get('pct')}%)",
                )
            )

        # Constant column.
        if semantic == SEMANTIC_CONSTANT:
            suggestions.append(
                _suggestion(
                    name,
                    "constant_column",
                    "low",
                    "Column has a single value — likely safe to drop",
                    "Zero variance / one distinct value",
                )
            )

        # Numeric-looking text.
        if base == DTYPE_STRING and semantic == SEMANTIC_NUMERIC:
            suggestions.append(
                _suggestion(
                    name,
                    "numeric_as_text",
                    "medium",
                    "Convert this text column to a numeric type",
                    "Values are stored as text but parse as numbers",
                )
            )

        # Date-looking text.
        if base == DTYPE_STRING and semantic == SEMANTIC_DATETIME:
            suggestions.append(
                _suggestion(
                    name,
                    "date_as_text",
                    "medium",
                    "Parse this text column into a datetime type",
                    "Values look like dates/timestamps stored as text",
                )
            )

        # High-cardinality categorical (likely ID or free text).
        if semantic in (SEMANTIC_ID, SEMANTIC_TEXT) and base == DTYPE_STRING:
            suggestions.append(
                _suggestion(
                    name,
                    "high_cardinality",
                    "low",
                    "High-cardinality column — treat as ID/free text, not a category",
                    f"{col.get('unique_count')} distinct values "
                    f"({col.get('unique_pct')}% of rows)",
                )
            )

        # Outliers.
        if name in outliers:
            info = outliers[name]
            suggestions.append(
                _suggestion(
                    name,
                    "outliers",
                    "low",
                    "Review potential outliers (e.g. cap, winsorize, or verify)",
                    f"{info.get('count')} values outside "
                    f"[{round(info.get('lower_bound', 0), 2)}, "
                    f"{round(info.get('upper_bound', 0), 2)}]",
                )
            )

        # Skewed numeric distribution.
        stats = numeric_stats.get(name)
        if stats and stats.get("skew") is not None:
            if abs(float(stats["skew"])) >= SKEW_THRESHOLD:
                suggestions.append(
                    _suggestion(
                        name,
                        "skewed_distribution",
                        "low",
                        "Consider a log/Box-Cox transform for skewed values",
                        f"Skew = {round(float(stats['skew']), 2)}",
                    )
                )

    return suggestions
