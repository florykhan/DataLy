"""Rule-based chart recommendations from profile metadata.

No AI/heuristic ML — recommendations are derived purely from column types,
cardinality, row count and missingness.

Each recommendation carries BOTH the legacy keys consumed by the existing API
schema (``chart_type``, ``x_column``, ``y_column``, ``reason``) and richer keys
(``type``, ``title``, ``x``, ``y``, ``columns``, ``priority``). The legacy keys
keep the response contract intact; the rich keys are additive metadata stored
in profile.json.
"""

from typing import Any

from app.pipeline.spark.schema_inference import (
    SEMANTIC_BOOLEAN,
    SEMANTIC_CATEGORICAL,
    SEMANTIC_DATETIME,
    SEMANTIC_NUMERIC,
)

# Pie charts only make sense for a small number of categories.
_PIE_MAX_CARDINALITY = 6
# Above this cardinality a bar/category axis becomes unreadable.
_BAR_MAX_CARDINALITY = 30
_MAX_RECOMMENDATIONS = 8


def _rec(
    chart_type: str,
    title: str,
    reason: str,
    priority: int,
    x: str | None = None,
    y: str | None = None,
    columns: list[str] | None = None,
) -> dict[str, Any]:
    cols = columns if columns is not None else [c for c in (x, y) if c]
    return {
        # Legacy contract keys (consumed by ChartRecommendation schema).
        "chart_type": chart_type,
        "x_column": x,
        "y_column": y,
        "reason": reason,
        # Rich additive keys.
        "type": chart_type,
        "title": title,
        "x": x,
        "y": y,
        "columns": cols,
        "priority": priority,
    }


def _cardinality(col: dict[str, Any]) -> int:
    return int(col.get("unique_count", 0) or 0)


def recommend_charts(columns: list[dict[str, Any]], row_count: int) -> list[dict[str, Any]]:
    if row_count == 0 or not columns:
        return []

    def of(*types: str) -> list[dict[str, Any]]:
        return [c for c in columns if c.get("semantic_type", c.get("dtype")) in types]

    numeric = of(SEMANTIC_NUMERIC)
    categorical = of(SEMANTIC_CATEGORICAL)
    booleans = of(SEMANTIC_BOOLEAN)
    temporal = of(SEMANTIC_DATETIME)

    # Fall back to base dtype labels if semantic types are absent (older callers).
    if not numeric:
        numeric = [c for c in columns if c.get("dtype") in ("integer", "float")]
    if not categorical:
        categorical = [c for c in columns if c.get("dtype") == "string"]
    if not temporal:
        temporal = [c for c in columns if c.get("dtype") == "datetime"]

    low_card_categorical = [c for c in categorical if _cardinality(c) <= _BAR_MAX_CARDINALITY]

    recs: list[dict[str, Any]] = []

    # Time series — highest value when present.
    if temporal and numeric:
        recs.append(
            _rec(
                "line",
                f"{numeric[0]['name']} over {temporal[0]['name']}",
                "Show how a numeric measure changes over time",
                priority=1,
                x=temporal[0]["name"],
                y=numeric[0]["name"],
            )
        )

    # Category vs measure.
    if low_card_categorical and numeric:
        recs.append(
            _rec(
                "bar",
                f"{numeric[0]['name']} by {low_card_categorical[0]['name']}",
                "Compare a numeric measure across categories",
                priority=2,
                x=low_card_categorical[0]["name"],
                y=numeric[0]["name"],
            )
        )

    # Distribution of a numeric column.
    if numeric:
        recs.append(
            _rec(
                "histogram",
                f"Distribution of {numeric[0]['name']}",
                "Inspect the distribution / spread of a numeric column",
                priority=3,
                x=numeric[0]["name"],
            )
        )

    # Correlation between two numerics.
    if len(numeric) >= 2:
        recs.append(
            _rec(
                "scatter",
                f"{numeric[0]['name']} vs {numeric[1]['name']}",
                "Explore correlation between two numeric columns",
                priority=3,
                x=numeric[0]["name"],
                y=numeric[1]["name"],
            )
        )

    # Spread / outliers of a numeric column across a category.
    if numeric and low_card_categorical:
        recs.append(
            _rec(
                "box",
                f"Spread of {numeric[0]['name']} by {low_card_categorical[0]['name']}",
                "Compare distribution and outliers across groups",
                priority=4,
                x=low_card_categorical[0]["name"],
                y=numeric[0]["name"],
            )
        )
    elif numeric:
        recs.append(
            _rec(
                "box",
                f"Spread of {numeric[0]['name']}",
                "Visualize spread and outliers of a numeric column",
                priority=4,
                y=numeric[0]["name"],
            )
        )

    # Pie only for genuinely low-cardinality categories/booleans.
    pie_candidates = [
        c for c in (categorical + booleans) if 0 < _cardinality(c) <= _PIE_MAX_CARDINALITY
    ]
    if pie_candidates:
        recs.append(
            _rec(
                "pie",
                f"Share of {pie_candidates[0]['name']}",
                "Show proportion of a low-cardinality category",
                priority=5,
                x=pie_candidates[0]["name"],
            )
        )

    # Counts per category when there is no numeric measure to aggregate.
    if low_card_categorical and not numeric:
        recs.append(
            _rec(
                "bar",
                f"Count by {low_card_categorical[0]['name']}",
                "Count rows per category",
                priority=5,
                x=low_card_categorical[0]["name"],
            )
        )

    recs.sort(key=lambda r: r["priority"])
    return recs[:_MAX_RECOMMENDATIONS]
