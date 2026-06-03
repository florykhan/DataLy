"""Infer column types from Spark or pandas dtypes."""

from typing import Any


def spark_dtype_to_label(dtype: str) -> str:
    d = str(dtype).lower()
    if "int" in d or "long" in d or "short" in d or "byte" in d:
        return "integer"
    if "double" in d or "float" in d or "decimal" in d:
        return "float"
    if "bool" in d:
        return "boolean"
    if "date" in d or "timestamp" in d:
        return "datetime"
    return "string"


def infer_columns_pandas(df) -> list[dict[str, Any]]:
    columns = []
    n = len(df)
    for name in df.columns:
        missing = int(df[name].isna().sum())
        columns.append(
            {
                "name": str(name),
                "dtype": spark_dtype_to_label(str(df[name].dtype)),
                "missing_count": missing,
                "missing_pct": round((missing / n * 100) if n else 0, 4),
            }
        )
    return columns
