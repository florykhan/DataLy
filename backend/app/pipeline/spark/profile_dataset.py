"""
Batch profiling job — PySpark when available, pandas fallback for local dev without Spark.

Writes: data_lake/processed/{dataset_id}/profile.json
"""

import json
from pathlib import Path
from typing import Any

import pandas as pd

from app.core.config import settings
from app.pipeline.spark.chart_recommender import recommend_charts
from app.pipeline.spark.schema_inference import infer_columns_pandas, spark_dtype_to_label
from app.pipeline.spark.stats_calculator import (
    categorical_summaries_pandas,
    missing_values_pandas,
    numeric_stats_pandas,
)
from app.utils.logging import get_logger

logger = get_logger(__name__)


def _profile_with_pandas(csv_path: Path) -> dict[str, Any]:
    df = pd.read_csv(csv_path)
    row_count = len(df)
    columns = infer_columns_pandas(df)
    preview = df.head(20).astype(object).where(pd.notna(df.head(20)), None).to_dict(orient="records")
    for row in preview:
        for k, v in row.items():
            if hasattr(v, "item"):
                row[k] = v.item()
            elif pd.isna(v):
                row[k] = None

    profile = {
        "row_count": row_count,
        "column_count": len(df.columns),
        "columns": columns,
        "summary_stats": numeric_stats_pandas(df),
        "categorical_summaries": categorical_summaries_pandas(df),
        "missing_values": missing_values_pandas(df),
        "preview": preview,
        "chart_recommendations": recommend_charts(columns, row_count),
        "engine": "pandas",
    }
    return profile


def _profile_with_spark(csv_path: Path) -> dict[str, Any]:
    from pyspark.sql import SparkSession

    spark = (
        SparkSession.builder.appName(settings.SPARK_APP_NAME)
        .master(settings.SPARK_MASTER)
        .getOrCreate()
    )
    try:
        df = spark.read.option("header", True).option("inferSchema", True).csv(str(csv_path))
        row_count = df.count()
        schema = df.schema
        columns = []
        for field in schema.fields:
            missing = df.filter(df[field.name].isNull()).count()
            columns.append(
                {
                    "name": field.name,
                    "dtype": spark_dtype_to_label(field.dataType.simpleString()),
                    "missing_count": missing,
                    "missing_pct": round((missing / row_count * 100) if row_count else 0, 4),
                }
            )
        preview_rows = [row.asDict() for row in df.limit(20).collect()]
        pdf = df.limit(50000).toPandas()
        profile = {
            "row_count": row_count,
            "column_count": len(columns),
            "columns": columns,
            "summary_stats": numeric_stats_pandas(pdf),
            "categorical_summaries": categorical_summaries_pandas(pdf),
            "missing_values": missing_values_pandas(pdf),
            "preview": preview_rows,
            "chart_recommendations": recommend_charts(columns, row_count),
            "engine": "pyspark",
        }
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

    out_path.write_text(json.dumps(profile, indent=2, default=str), encoding="utf-8")
    logger.info("Wrote profile to %s (%s)", out_path, profile.get("engine"))
    return profile


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Profile a CSV dataset")
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    run_profile(args.input, args.output)
