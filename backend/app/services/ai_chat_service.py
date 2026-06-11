"""
DataLy AI chatbot — answers dataset questions using Gemini.

Only the dataset *profile* metadata is sent to the model (never the raw CSV).
Reuses the safe-context helper from ai_summary_service and adds the optional
data-quality / cleaning fields when present.
"""

import json
import time
from typing import Any

from app.config import settings
from app.services.ai_summary_service import build_prompt_context
from app.utils.logging import get_logger

logger = get_logger(__name__)

# Transient 5xx errors (model overloaded) are retried with short backoff.
_MAX_RETRIES = 3
_RETRY_BACKOFF_SECONDS = 1.5

SYSTEM_INSTRUCTION = (
    "You are DataLy AI Assistant. You answer questions about the uploaded "
    "dataset using only the dataset profile provided. If the profile does not "
    "contain enough information, say that the dataset profile does not include "
    "enough information. Do not make up exact values. Explain in clear "
    "business/data-analysis language."
)

# Number of preview rows to include (small sample only — never the full data).
_PREVIEW_SAMPLE = 5


class ChatConfigError(RuntimeError):
    """Raised when the Gemini client cannot be configured (missing key/package)."""


class ChatGenerationError(RuntimeError):
    """Raised when the model call fails."""


def _build_context(profile: dict[str, Any], dataset_name: str | None) -> dict[str, Any]:
    """Profile-only context safe to send to the model."""
    ctx = build_prompt_context(profile)  # row_count, columns, missing, stats, categoricals, charts
    ctx["dataset_name"] = dataset_name
    for key in ("data_quality", "cleaning_suggestions", "warnings"):
        value = profile.get(key)
        if value is not None:
            ctx[key] = value
    preview = profile.get("preview") or []
    if preview:
        ctx["preview_sample"] = preview[:_PREVIEW_SAMPLE]
    return ctx


def _build_prompt(context: dict[str, Any], message: str) -> str:
    return (
        "Dataset profile (JSON):\n"
        f"{json.dumps(context, default=str)}\n\n"
        f"User question: {message}\n\n"
        "Answer using only the dataset profile above."
    )


def answer_question(
    profile_json: str,
    message: str,
    dataset_name: str | None = None,
) -> tuple[str, str]:
    """Return (answer, model_name). Raises ChatConfigError / ChatGenerationError."""
    if not settings.GEMINI_API_KEY:
        raise ChatConfigError("GEMINI_API_KEY is not configured")

    try:
        from google import genai
        from google.genai import errors as genai_errors
        from google.genai import types
    except ImportError as exc:  # pragma: no cover - dependency missing
        raise ChatConfigError("google-genai is not installed") from exc

    profile = json.loads(profile_json)
    context = _build_context(profile, dataset_name)
    prompt = _build_prompt(context, message)

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    config = types.GenerateContentConfig(system_instruction=SYSTEM_INSTRUCTION)

    # Try the primary model, then the fallback if it stays overloaded (503).
    models: list[str] = []
    for name in (settings.GEMINI_MODEL, settings.GEMINI_FALLBACK_MODEL):
        if name and name not in models:
            models.append(name)

    last_exc: Exception | None = None
    for model_name in models:
        for attempt in range(1, _MAX_RETRIES + 1):
            try:
                response = client.models.generate_content(
                    model=model_name, contents=prompt, config=config
                )
                answer = (getattr(response, "text", None) or "").strip()
                if not answer:
                    answer = (
                        "The dataset profile does not include enough information "
                        "to answer that."
                    )
                logger.info("Generated chat answer with %s (%d chars)", model_name, len(answer))
                return answer, model_name
            except genai_errors.ServerError as exc:
                # Transient (e.g. 503 model overloaded) — retry, then try fallback.
                last_exc = exc
                logger.warning(
                    "Gemini transient error [%s] (attempt %d/%d): %s",
                    model_name, attempt, _MAX_RETRIES, exc,
                )
                if attempt < _MAX_RETRIES:
                    time.sleep(_RETRY_BACKOFF_SECONDS * attempt)
            except genai_errors.ClientError as exc:
                # 429 = quota exhausted for this model — retrying won't help within
                # the window, so move straight to the next model.
                last_exc = exc
                if getattr(exc, "code", None) == 429:
                    logger.warning("Gemini quota exhausted for %s; trying next model", model_name)
                    break
                # Other client errors (400/403 etc.) — fail fast.
                logger.exception("Gemini generation failed: %s", exc)
                raise ChatGenerationError(str(exc)) from exc
            except Exception as exc:
                logger.exception("Gemini generation failed: %s", exc)
                raise ChatGenerationError(str(exc)) from exc
        logger.warning("Model %s unavailable after retries; trying next", model_name)

    logger.error("All Gemini models unavailable")
    raise ChatGenerationError(str(last_exc) if last_exc else "Model unavailable")
