"""Profile a CSV dataset into data_lake/processed/{dataset_id}/profile.json.

Engine: PySpark when ``SPARK_ENABLED`` (with automatic pandas fallback), else
pandas. The output dict keeps all original fields and adds optional ones:

    Always present (legacy contract):
        row_count, column_count, columns, summary_stats,
        categorical_summaries, missing_values, preview,
        chart_recommendations, engine
    Additive (optional):
        data_quality, cleaning_suggestions, duplicate_count,
        inferred_relationships, warnings, generated_at
"""

import json
import math
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd

from app.config import settings
from app.pipeline.spark.chart_recommender import recommend_charts
from app.pipeline.spark.cleaning_suggestions import build_cleaning_suggestions
from app.pipeline.spark.quality_checks import build_data_quality, detect_relationships
from app.pipeline.spark.schema_inference import infer_columns_pandas, spark_dtype_to_label
from app.pipeline.spark.stats_calculator import (
    categorical_summaries_pandas,
    detect_outliers,
    duplicate_row_count,
    missing_values_pandas,
    numeric_stats_pandas,
)
from app.utils.logging import get_logger

logger = get_logger(__name__)

_PREVIEW_ROWS = 20
# Cap the rows pulled into pandas for stats when using Spark on big datasets.
_SPARK_PANDAS_CAP = 50000


def _json_safe(obj: Any) -> Any:
    """Recursively convert a value into something json.dumps can emit safely.

    Handles numpy/pandas scalars, NaN/Inf (-> None), and datetime-like values.
    """
    if obj is None:
        return None
    if isinstance(obj, bool):
        return obj
    if isinstance(obj, (int, str)):
        return obj
    if isinstance(obj, float):
        return None if (math.isnan(obj) or math.isinf(obj)) else obj
    if isinstance(obj, dict):
        return {str(k): _json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple, set)):
        return [_json_safe(v) for v in obj]
    if hasattr(obj, "item"):  # numpy / pandas scalar
        try:
            return _json_safe(obj.item())
        except Exception:
            return str(obj)
    if hasattr(obj, "isoformat"):  # datetime / Timestamp
        return obj.isoformat()
    try:
        if pd.isna(obj):
            return None
    except (TypeError, ValueError):
        pass
    return str(obj)


def _build_preview(df: pd.DataFrame) -> list[dict[str, Any]]:
    head = df.head(_PREVIEW_ROWS)
    records = head.astype(object).where(pd.notna(head), None).to_dict(orient="records")
    return _json_safe(records)


def _assemble_profile(
    df: pd.DataFrame,
    columns: list[dict[str, Any]],
    preview: list[dict[str, Any]],
    engine: str,
) -> dict[str, Any]:
    row_count = len(df)
    numeric_stats = numeric_stats_pandas(df)
    missing = missing_values_pandas(df)
    outliers = detect_outliers(df)
    duplicates = duplicate_row_count(df)
    data_quality, warnings_list = build_data_quality(
        df, columns, duplicates, missing, outliers
    )
    suggestions = build_cleaning_suggestions(
        columns, missing, duplicates, outliers, numeric_stats
    )
    relationships = detect_relationships(df, columns)

    profile = {
        # Legacy contract fields.
        "row_count": row_count,
        "column_count": len(columns),
        "columns": columns,
        "summary_stats": numeric_stats,
        "categorical_summaries": categorical_summaries_pandas(df),
        "missing_values": missing,
        "preview": preview,
        "chart_recommendations": recommend_charts(columns, row_count),
        "engine": engine,
        # Additive optional fields.
        "data_quality": data_quality,
        "cleaning_suggestions": suggestions,
        "duplicate_count": duplicates,
        "inferred_relationships": relationships,
        "warnings": warnings_list,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
    return _json_safe(profile)


def _profile_with_pandas(csv_path: Path) -> dict[str, Any]:
    df = pd.read_csv(csv_path)
    columns = infer_columns_pandas(df)
    preview = _build_preview(df)
    return _assemble_profile(df, columns, preview, engine="pandas")


def _profile_with_spark(csv_path: Path) -> dict[str, Any]:
    from pyspark.sql import SparkSession

    spark = (
        SparkSession.builder.appName(settings.SPARK_APP_NAME)
        .master(settings.SPARK_MASTER)
        .getOrCreate()
    )
    try:
        sdf = spark.read.option("header", True).option("inferSchema", True).csv(str(csv_path))
        row_count = sdf.count()

        # Pull a bounded sample into pandas for the rich stats / quality logic so
        # we reuse one implementation across both engines.
        pdf = sdf.limit(_SPARK_PANDAS_CAP).toPandas()
        columns = infer_columns_pandas(pdf)

        # Use Spark's own counts for accurate full-dataset missing values.
        for col in columns:
            name = col["name"]
            if name in sdf.columns:
                missing = sdf.filter(sdf[name].isNull()).count()
                col["missing_count"] = missing
                col["missing_pct"] = round((missing / row_count * 100) if row_count else 0, 4)
                col["dtype"] = spark_dtype_to_label(
                    dict(sdf.dtypes).get(name, col["dtype"])
                )

        preview = _build_preview(pdf)
        profile = _assemble_profile(pdf, columns, preview, engine="pyspark")
        # Spark knows the true row count even when stats sampled a subset.
        profile["row_count"] = row_count
        profile["column_count"] = len(columns)
        return profile
    finally:
        spark.stop()


def run_profile(raw_csv_path: str | Path, output_json_path: str | Path) -> dict[str, Any]:
    csv_path = Path(raw_csv_path)
    out_path = Path(output_json_path)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    if settings.SPARK_ENABLED:
        try:
            profile = _profile_with_spark(csv_path)
        except Exception as exc:
            logger.warning("Spark profiling failed, using pandas fallback: %s", exc)
            profile = _profile_with_pandas(csv_path)
    else:
        profile = _profile_with_pandas(csv_path)

    out_path.write_text(json.dumps(profile, indent=2, allow_nan=False), encoding="utf-8")
    logger.info(
        "Wrote profile to %s (engine=%s, rows=%s, quality=%s)",
        out_path,
        profile.get("engine"),
        profile.get("row_count"),
        profile.get("data_quality", {}).get("score"),
    )
    return profile


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Profile a CSV dataset")
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    run_profile(args.input, args.output)
