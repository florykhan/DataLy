"""Numeric and categorical summary statistics plus quality primitives.

The ``numeric_stats_pandas`` / ``categorical_summaries_pandas`` /
``missing_values_pandas`` functions preserve their original output shape so the
existing API contract and frontend keep working. Extra keys (e.g. ``median``,
``skew``) are additive and safe to ignore.
"""

from typing import Any

import pandas as pd

# Distributions with |skew| above this are flagged as skewed.
SKEW_THRESHOLD = 1.0
# IQR multiplier used for Tukey outlier fences.
_IQR_MULTIPLIER = 1.5


def numeric_stats_pandas(df: pd.DataFrame) -> dict[str, Any]:
    """Per-numeric-column describe() output, enriched with median/skew.

    Output keys per column keep the original pandas ``describe`` names
    (count, mean, std, min, 25%, 50%, 75%, max) for backward compatibility.
    """
    numeric = df.select_dtypes(include=["number"])
    if numeric.empty:
        return {}

    desc = numeric.describe().to_dict()
    result: dict[str, Any] = {}
    for col, stats in desc.items():
        clean = {k: (float(v) if pd.notna(v) else None) for k, v in stats.items()}
        series = numeric[col].dropna()
        clean["median"] = float(series.median()) if not series.empty else None
        try:
            skew = float(series.skew()) if len(series) >= 3 else 0.0
        except Exception:
            skew = 0.0
        clean["skew"] = None if pd.isna(skew) else skew
        result[str(col)] = clean
    return result


def categorical_summaries_pandas(df: pd.DataFrame, max_top: int = 5) -> dict[str, Any]:
    cat = df.select_dtypes(include=["object", "string", "category", "bool"])
    result: dict[str, Any] = {}
    for col in cat.columns:
        vc = df[col].value_counts(dropna=True).head(max_top)
        result[str(col)] = {
            "unique": int(df[col].nunique(dropna=True)),
            "top_values": {str(k): int(v) for k, v in vc.items()},
        }
    return result


def missing_values_pandas(df: pd.DataFrame) -> dict[str, Any]:
    n = len(df)
    out: dict[str, Any] = {}
    for col in df.columns:
        c = int(df[col].isna().sum())
        if c > 0:
            out[str(col)] = {"count": c, "pct": round(c / n * 100, 4) if n else 0}
    return out


def duplicate_row_count(df: pd.DataFrame) -> int:
    """Number of rows that are exact duplicates of an earlier row."""
    if df.empty:
        return 0
    try:
        return int(df.duplicated(keep="first").sum())
    except TypeError:
        # Unhashable cell types (rare for CSV) — fall back to string view.
        return int(df.astype(str).duplicated(keep="first").sum())


def detect_outliers(df: pd.DataFrame) -> dict[str, Any]:
    """IQR-based outlier counts per numeric column."""
    numeric = df.select_dtypes(include=["number"])
    out: dict[str, Any] = {}
    n = len(df)
    for col in numeric.columns:
        series = numeric[col].dropna()
        if len(series) < 4:
            continue
        q1 = float(series.quantile(0.25))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1
        if iqr == 0:
            continue
        lower = q1 - _IQR_MULTIPLIER * iqr
        upper = q3 + _IQR_MULTIPLIER * iqr
        count = int(((series < lower) | (series > upper)).sum())
        if count > 0:
            out[str(col)] = {
                "count": count,
                "pct": round(count / n * 100, 4) if n else 0,
                "lower_bound": lower,
                "upper_bound": upper,
            }
    return out
