from typing import Any

from pydantic import BaseModel


class ColumnInfo(BaseModel):
    name: str
    dtype: str
    missing_count: int = 0
    missing_pct: float = 0.0


class ChartRecommendation(BaseModel):
    chart_type: str
    x_column: str | None = None
    y_column: str | None = None
    reason: str = ""


class DatasetSummary(BaseModel):
    id: str
    name: str
    status: str
    row_count: int | None = None
    column_count: int | None = None


class DatasetDetail(DatasetSummary):
    preview: list[dict[str, Any]] = []
    columns: list[ColumnInfo] = []
    summary_stats: dict[str, Any] = {}
    chart_recommendations: list[ChartRecommendation] = []
    ai_explanation: str | None = None
