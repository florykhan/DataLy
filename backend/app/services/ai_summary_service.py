"""
AI dataset summary — sends only profile metadata to the LLM, never the full CSV.

MVP: rule-based placeholder. Phase 2: OpenAI / Azure OpenAI with structured prompt.
"""

import json
from typing import Any

from app.utils.logging import get_logger

logger = get_logger(__name__)


def build_prompt_context(profile: dict[str, Any]) -> dict[str, Any]:
    """Subset of profile safe to send to an LLM."""
    return {
        "row_count": profile.get("row_count"),
        "column_count": profile.get("column_count"),
        "columns": profile.get("columns"),
        "missing_values": profile.get("missing_values"),
        "summary_stats": profile.get("summary_stats"),
        "categorical_summaries": profile.get("categorical_summaries"),
        "chart_recommendations": profile.get("chart_recommendations"),
    }


def generate_summary(profile: dict[str, Any]) -> str:
    """
    MVP placeholder summary. FastAPI integration: call after status=completed.
    Future: POST context to LLM with OPENAI_API_KEY.
    """
    ctx = build_prompt_context(profile)
    rows = ctx.get("row_count", 0)
    cols = ctx.get("column_count", 0)
    missing = ctx.get("missing_values") or {}
    charts = ctx.get("chart_recommendations") or []

    parts = [
        f"This dataset contains {rows:,} rows and {cols} columns.",
    ]
    if missing:
        cols_missing = ", ".join(missing.keys())
        parts.append(f"Missing values were detected in: {cols_missing}.")
    else:
        parts.append("No missing values were detected in the profiled columns.")
    if charts:
        parts.append(
            f"Suggested visualizations include {charts[0]['chart_type']} "
            f"({charts[0].get('reason', '')})."
        )
    parts.append(
        "(AI summary MVP — connect LLM in ai_summary_service when API key is configured.)"
    )
    logger.info("Generated placeholder AI summary for %s rows", rows)
    return " ".join(parts)


def generate_summary_from_json(profile_json: str) -> str:
    return generate_summary(json.loads(profile_json))
