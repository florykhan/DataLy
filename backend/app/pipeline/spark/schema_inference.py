"""Infer column types from Spark or pandas dtypes.

Each column dict keeps the legacy contract fields consumed by the API schema
(``name``, ``dtype``, ``missing_count``, ``missing_pct``) and adds optional
enrichment fields (``unique_count``, ``unique_pct``, ``semantic_type``,
``sample_values``) that downstream pipeline steps use for quality checks,
cleaning suggestions and chart recommendations.
"""

import warnings
from typing import Any

import pandas as pd

# Base dtype labels — these are the values the frontend already understands.
DTYPE_INTEGER = "integer"
DTYPE_FLOAT = "float"
DTYPE_BOOLEAN = "boolean"
DTYPE_DATETIME = "datetime"
DTYPE_STRING = "string"

# Richer semantic categories used internally by the pipeline.
SEMANTIC_NUMERIC = "numeric"
SEMANTIC_CATEGORICAL = "categorical"
SEMANTIC_DATETIME = "datetime"
SEMANTIC_BOOLEAN = "boolean"
SEMANTIC_TEXT = "text"
SEMANTIC_ID = "id"
SEMANTIC_CONSTANT = "constant"
SEMANTIC_EMPTY = "empty"

_BOOL_TOKENS = {"true", "false", "yes", "no", "t", "f", "y", "n", "0", "1"}

# Detection thresholds (kept as module constants so they are easy to tune/test).
_PARSE_THRESHOLD = 0.9
_HIGH_CARDINALITY_RATIO = 0.5
_CATEGORICAL_MAX_UNIQUE = 50


def spark_dtype_to_label(dtype: str) -> str:
    """Map a Spark/pandas dtype string to one of the base frontend labels."""
    d = str(dtype).lower()
    if "int" in d or "long" in d or "short" in d or "byte" in d:
        return DTYPE_INTEGER
    if "double" in d or "float" in d or "decimal" in d:
        return DTYPE_FLOAT
    if "bool" in d:
        return DTYPE_BOOLEAN
    if "date" in d or "timestamp" in d:
        return DTYPE_DATETIME
    return DTYPE_STRING


def _looks_numeric(series: pd.Series, threshold: float = _PARSE_THRESHOLD) -> bool:
    non_null = series.dropna()
    if non_null.empty:
        return False
    coerced = pd.to_numeric(non_null, errors="coerce")
    return float(coerced.notna().mean()) >= threshold


def _looks_datetime(series: pd.Series, threshold: float = _PARSE_THRESHOLD) -> bool:
    non_null = series.dropna().astype(str)
    if non_null.empty:
        return False
    # Avoid spamming the logs with pandas' "could not infer format" warnings.
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        coerced = pd.to_datetime(non_null, errors="coerce")
    # Pure integers parse as datetimes but almost never are dates — guard.
    if _looks_numeric(non_null, threshold=0.95):
        return False
    return float(coerced.notna().mean()) >= threshold


def _looks_boolean(series: pd.Series) -> bool:
    non_null = series.dropna()
    if non_null.empty:
        return False
    tokens = {str(v).strip().lower() for v in non_null.unique()}
    return len(tokens) <= 3 and tokens.issubset(_BOOL_TOKENS)


def infer_semantic_type(
    series: pd.Series,
    base_label: str,
    unique_count: int,
    row_count: int,
) -> str:
    """Best-effort semantic classification used by cleaning/chart logic."""
    if row_count == 0 or unique_count == 0:
        return SEMANTIC_EMPTY
    if unique_count == 1:
        return SEMANTIC_CONSTANT

    if base_label in (DTYPE_INTEGER, DTYPE_FLOAT):
        # A numeric column that is unique per row is almost always an identifier.
        if unique_count == row_count and base_label == DTYPE_INTEGER:
            return SEMANTIC_ID
        return SEMANTIC_NUMERIC
    if base_label == DTYPE_BOOLEAN:
        return SEMANTIC_BOOLEAN
    if base_label == DTYPE_DATETIME:
        return SEMANTIC_DATETIME

    # Object / string columns — try to recover a more specific type.
    if _looks_boolean(series):
        return SEMANTIC_BOOLEAN
    if _looks_numeric(series):
        return SEMANTIC_NUMERIC
    if _looks_datetime(series):
        return SEMANTIC_DATETIME
    if unique_count == row_count:
        return SEMANTIC_ID
    if unique_count / row_count > _HIGH_CARDINALITY_RATIO or unique_count > _CATEGORICAL_MAX_UNIQUE:
        return SEMANTIC_TEXT
    return SEMANTIC_CATEGORICAL


def _sample_values(series: pd.Series, limit: int = 5) -> list[Any]:
    out: list[Any] = []
    for v in series.dropna().unique()[:limit]:
        out.append(v.item() if hasattr(v, "item") else v)
    return out


def infer_columns_pandas(df: pd.DataFrame) -> list[dict[str, Any]]:
    """Return per-column metadata.

    Legacy fields (always present): name, dtype, missing_count, missing_pct.
    Enrichment fields: unique_count, unique_pct, semantic_type, sample_values.
    """
    columns: list[dict[str, Any]] = []
    n = len(df)
    for name in df.columns:
        series = df[name]
        missing = int(series.isna().sum())
        unique = int(series.nunique(dropna=True))
        base = spark_dtype_to_label(str(series.dtype))
        semantic = infer_semantic_type(series, base, unique, n)
        columns.append(
            {
                "name": str(name),
                "dtype": base,
                "missing_count": missing,
                "missing_pct": round((missing / n * 100) if n else 0, 4),
                "unique_count": unique,
                "unique_pct": round((unique / n * 100) if n else 0, 4),
                "semantic_type": semantic,
                "sample_values": _sample_values(series),
            }
        )
    return columns
