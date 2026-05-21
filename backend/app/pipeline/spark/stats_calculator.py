"""Numeric and categorical summary statistics."""

from typing import Any

import pandas as pd


def numeric_stats_pandas(df: pd.DataFrame) -> dict[str, Any]:
    numeric = df.select_dtypes(include=["number"])
    if numeric.empty:
        return {}
    desc = numeric.describe().to_dict()
    return {col: {k: float(v) if pd.notna(v) else None for k, v in stats.items()} for col, stats in desc.items()}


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
