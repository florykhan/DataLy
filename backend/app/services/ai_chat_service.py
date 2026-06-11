"""
DataLy AI chatbot — answers dataset questions using Gemini.

Only the dataset *profile* metadata is sent to the model (never the raw CSV).
Reuses the safe-context helper from ai_summary_service and adds the optional
data-quality / cleaning fields when present.
"""

import json
import re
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
    "You are DataLy AI Assistant, a concise senior data analyst. You answer "
    "questions about the uploaded dataset using ONLY the dataset profile "
    "provided.\n"
    "\n"
    "Style rules (follow strictly):\n"
    "- Default to short, direct answers. Get to the point.\n"
    "- For broad/overview questions, use 5-7 short bullet points maximum.\n"
    "- Do not list every column unless the user explicitly asks for all "
    "columns. Mention only the key fields.\n"
    "- Never dump or repeat the raw profile/JSON metadata back to the user.\n"
    "- Write plain text that reads well in a small chat bubble.\n"
    "- Do NOT use markdown bold (**text**), headings (#), or tables.\n"
    "- Use simple '- ' bullets for lists; keep each bullet to one short line.\n"
    "- Avoid long paragraphs; prefer a one-line intro then a few bullets.\n"
    "\n"
    "When asked for a general overview or 'everything about this dataset', "
    "summarize only the most important things:\n"
    "- what the dataset is likely about\n"
    "- row and column count\n"
    "- the key fields (not every column)\n"
    "- important data quality issues\n"
    "- useful analysis opportunities\n"
    "Then, only when helpful, end with 1-2 suggested next questions.\n"
    "\n"
    "If the profile lacks the information needed, clearly say the dataset "
    "profile does not include that. Never invent exact values."
)

# Number of preview rows to include (small sample only — never the full data).
_PREVIEW_SAMPLE = 5

# Post-processing limits for tidy, chat-friendly output.
_MAX_ANSWER_CHARS = 2000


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
        "Dataset profile (JSON, for your reference only — do not echo it back):\n"
        f"{json.dumps(context, default=str)}\n\n"
        f"User question: {message}\n\n"
        "Answer in clean plain text following these rules:\n"
        "- Use at most 8 short bullets unless the user explicitly asks for deep detail.\n"
        "- Do NOT use markdown bold like **text**, headings, or tables.\n"
        "- Do NOT enumerate every column by default; mention only key fields.\n"
        "- Do NOT include or repeat the raw JSON/profile.\n"
        "- Keep the whole answer under ~250 words for general questions.\n"
        "Answer using only the dataset profile above."
    )


def _format_answer(text: str) -> str:
    """Tidy Gemini output for a simple chat bubble.

    Strips bold/heading markdown, collapses excess whitespace, normalizes
    bullets, and trims runaway length while keeping readable line breaks.
    """
    if not text:
        return text

    cleaned = text.strip()

    # Drop markdown bold/italic emphasis markers (**x**, __x__, *x*) but keep
    # the inner text. Done in order so ** is removed before single *.
    cleaned = re.sub(r"\*\*(.+?)\*\*", r"\1", cleaned)
    cleaned = re.sub(r"__(.+?)__", r"\1", cleaned)
    cleaned = re.sub(r"(?<!\*)\*(?!\s)(.+?)(?<!\s)\*(?!\*)", r"\1", cleaned)

    # Strip markdown heading hashes at line starts (e.g. "## Overview").
    cleaned = re.sub(r"(?m)^\s{0,3}#{1,6}\s*", "", cleaned)

    # Normalize bullet markers (*, •) to "- " for consistent rendering.
    cleaned = re.sub(r"(?m)^\s*[*•]\s+", "- ", cleaned)

    # Collapse 3+ blank lines down to a single blank line.
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    # Trim trailing spaces on each line.
    cleaned = re.sub(r"[ \t]+\n", "\n", cleaned)

    cleaned = cleaned.strip()

    # Hard safety cap so a runaway response can't flood the chat bubble.
    if len(cleaned) > _MAX_ANSWER_CHARS:
        cleaned = cleaned[:_MAX_ANSWER_CHARS].rstrip()
        # Cut back to the last sentence/line break for a clean ending.
        cut = max(cleaned.rfind(". "), cleaned.rfind("\n"))
        if cut > _MAX_ANSWER_CHARS * 0.6:
            cleaned = cleaned[: cut + 1].rstrip()
        cleaned += " …"

    return cleaned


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
                answer = _format_answer((getattr(response, "text", None) or "").strip())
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
