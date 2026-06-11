from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class DatasetUploadResponse(BaseModel):
    dataset_id: str
    filename: str
    status: str
    file_path: str
    message: str = "Upload received; processing started"


class DatasetSummary(BaseModel):
    id: str
    name: str
    workspace_id: int
    user_id: int
    original_filename: str
    status: str
    row_count: int | None = None
    column_count: int | None = None
    upload_time: datetime
    completed_at: datetime | None = None


class DatasetCreate(BaseModel):
    name: str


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


class DatasetProfile(BaseModel):
    dataset_id: str
    row_count: int
    column_count: int
    columns: list[ColumnInfo] = Field(default_factory=list)
    summary_stats: dict[str, Any] = Field(default_factory=dict)
    categorical_summaries: dict[str, Any] = Field(default_factory=dict)
    missing_values: dict[str, Any] = Field(default_factory=dict)
    preview: list[dict[str, Any]] = Field(default_factory=list)
    chart_recommendations: list[ChartRecommendation] = Field(default_factory=list)
    processed_path: str | None = None


class DatasetDetail(DatasetSummary):
    workspace_id: int
    user_id: int
    name: str
    file_path: str
    processed_path: str | None = None
    profile: DatasetProfile | None = None
    ai_summary: str | None = None


class ChatTurn(BaseModel):
    """A single prior message in the conversation (not persisted)."""

    role: str  # "user" or "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    # Prior conversation turns supplied by the client for short-term memory.
    history: list[ChatTurn] = Field(default_factory=list)


class ChatResponse(BaseModel):
    dataset_id: str
    message: str
    answer: str
    model: str


# Legacy auth/workspace routes (integer IDs) — align with pipeline model in a follow-up
class DatasetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    workspace_id: int
    user_id: int
    name: str
    file_path: str
    status: str
