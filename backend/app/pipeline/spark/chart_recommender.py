"""Heuristic chart recommendations from profile metadata."""

from typing import Any


def recommend_charts(columns: list[dict[str, Any]], row_count: int) -> list[dict[str, Any]]:
    if row_count == 0 or not columns:
        return []

    recs: list[dict[str, Any]] = []
    numeric = [c for c in columns if c["dtype"] in ("integer", "float")]
    categorical = [c for c in columns if c["dtype"] == "string"]
    temporal = [c for c in columns if c["dtype"] == "datetime"]

    if categorical and numeric:
        recs.append(
            {
                "chart_type": "bar",
                "x_column": categorical[0]["name"],
                "y_column": numeric[0]["name"],
                "reason": "Compare a numeric measure across categories",
            }
        )
    if temporal and numeric:
        recs.append(
            {
                "chart_type": "line",
                "x_column": temporal[0]["name"],
                "y_column": numeric[0]["name"],
                "reason": "Show numeric trend over time",
            }
        )
    if len(numeric) >= 2:
        recs.append(
            {
                "chart_type": "scatter",
                "x_column": numeric[0]["name"],
                "y_column": numeric[1]["name"],
                "reason": "Explore correlation between numeric columns",
            }
        )
    if categorical and len(categorical[0].get("name", "")) and row_count < 50000:
        recs.append(
            {
                "chart_type": "pie",
                "x_column": categorical[0]["name"],
                "y_column": None,
                "reason": "Distribution of categorical values",
            }
        )
    return recs[:5]
