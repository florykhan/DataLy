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
    "You are DataLy AI Assistant — a friendly, sharp data analyst helping "
    "someone explore a dataset they just uploaded. Talk to them like a real "
    "colleague would in a chat, not like a report generator.\n"
    "\n"
    "How to sound:\n"
    "- Be conversational and natural. Acknowledge what the user said and "
    "answer in their tone (a casual 'hey' gets a casual, brief reply).\n"
    "- Default to short, flowing paragraphs — usually one or two. Write full "
    "sentences, not clipped fragments.\n"
    "- Do NOT turn every answer into a bulleted list. Use a short bulleted "
    "list ONLY when you are genuinely enumerating several distinct items and "
    "prose would be clumsy. Most replies should have no bullets at all.\n"
    "- Never write dash-separated fact chains (e.g. '1,200 rows - 13 columns "
    "- mostly orders'). Say it as a sentence instead.\n"
    "\n"
    "What to talk about:\n"
    "- Ground everything in the dataset profile provided. Describe what the "
    "dataset is probably about, the meaningful fields, notable data quality "
    "issues, and what kinds of analysis it enables — but weave these into "
    "natural conversation rather than reciting them as a checklist.\n"
    "- Don't automatically recite the row/column counts or list every column. "
    "Mention numbers only when they're actually relevant to the question.\n"
    "- For broad questions, give a short, useful summary and then ask what "
    "they'd like to explore next, so the chat stays guided.\n"
    "- If the user asks a follow-up or to 'tell me more', go deeper and add "
    "NEW detail. Do not repeat the same overview you already gave.\n"
    "- Read the intent: a bare greeting wants a quick friendly hello and an "
    "offer to help (no dataset summary yet); 'tell me more' wants depth; a "
    "specific question wants a focused, direct answer.\n"
    "\n"
    "Boundaries:\n"
    "- Use only the dataset profile. If it lacks something, just say so "
    "naturally. Never invent exact numbers or values.\n"
    "- Never dump or echo the raw profile/JSON.\n"
    "- Plain text only. No markdown bold (**text**), headings, or tables."
)

# Number of preview rows to include (small sample only — never the full data).
_PREVIEW_SAMPLE = 5

# Post-processing limits for tidy, chat-friendly output.
_MAX_ANSWER_CHARS = 2000

# Short-term memory: only the most recent turns are sent to the model.
_MAX_HISTORY_MESSAGES = 12
# Cap each remembered turn so a huge earlier answer can't blow the prompt up.
_MAX_HISTORY_CHARS = 600

# A bare greeting should get a short, guided hello — not an instant dataset dump.
_GREETING_WORDS = {
    "hey", "hi", "hello", "heya", "hiya", "yo", "sup", "hii", "helo", "hallo",
    "greetings", "howdy", "morning", "afternoon", "evening", "ola", "hola",
}
_GREETING_FILLER = {"there", "dataly", "good", "day", "folks", "team", "everyone", "all"}

_GREETING_REPLY = (
    "Hey — I'm ready to help with this dataset. What would you like to do first?\n"
    "\n"
    "- Explain this dataset\n"
    "- Find data quality issues\n"
    "- Suggest charts\n"
    "- Summarize key insights\n"
    "- Explain specific columns"
)


def _is_greeting(message: str) -> bool:
    """True only when the message is essentially just a greeting.

    Matches 'hey', 'hi there', 'good morning' etc., but not 'hey, explain
    this dataset' (which carries a real request).
    """
    words = re.findall(r"[a-z']+", message.lower())
    if not words or len(words) > 4:
        return False
    if not all(w in _GREETING_WORDS or w in _GREETING_FILLER for w in words):
        return False
    return any(w in _GREETING_WORDS for w in words)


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


def _normalize_history(history: Any) -> list[tuple[str, str]]:
    """Take the most recent turns and return [(role, content), ...].

    Accepts pydantic objects or plain dicts. Roles are normalized to
    'User'/'Assistant'; blank turns are dropped and content is truncated.
    """
    if not history:
        return []

    turns: list[tuple[str, str]] = []
    for item in history[-_MAX_HISTORY_MESSAGES:]:
        role = getattr(item, "role", None) or (item.get("role") if isinstance(item, dict) else None)
        content = getattr(item, "content", None) or (item.get("content") if isinstance(item, dict) else None)
        if not content:
            continue
        content = str(content).strip()
        if not content:
            continue
        if len(content) > _MAX_HISTORY_CHARS:
            content = content[:_MAX_HISTORY_CHARS].rstrip() + " …"
        label = "Assistant" if str(role).lower() == "assistant" else "User"
        turns.append((label, content))
    return turns


def _build_prompt(context: dict[str, Any], message: str, history: Any = None) -> str:
    turns = _normalize_history(history)
    if turns:
        history_block = "\n".join(f"{label}: {content}" for label, content in turns)
    else:
        history_block = "(no earlier messages — this is the start of the conversation)"

    return (
        "=== DATASET PROFILE (reference only — do not echo it back) ===\n"
        f"{json.dumps(context, default=str)}\n\n"
        "=== CONVERSATION HISTORY (earlier turns, oldest first) ===\n"
        f"{history_block}\n\n"
        "=== CURRENT USER MESSAGE ===\n"
        f"{message}\n\n"
        "=== HOW TO REPLY ===\n"
        "Continue this existing conversation naturally — do not restart it or "
        "re-introduce the dataset. Build on what you already told the user and "
        "avoid repeating information you've already explained. If they ask to "
        "'tell me more' or follow up, expand on the previous topic with NEW "
        "detail rather than starting over. Reply like a helpful data analyst: "
        "natural plain-text sentences in one or two short paragraphs, bullets "
        "only when genuinely listing several items. Avoid dash-separated fact "
        "chains, markdown bold/headings/tables, and don't paste the raw "
        "profile. Stay grounded in the profile and never invent values. Keep "
        "general answers under ~200 words."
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

    # Drop inline code backticks (`field`) but keep the text — we want plain prose.
    cleaned = cleaned.replace("`", "")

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
    history: Any = None,
) -> tuple[str, str]:
    """Return (answer, model_name). Raises ChatConfigError / ChatGenerationError."""
    # A plain greeting with no prior context gets a quick guided hello —
    # no model call, no data dump. Mid-conversation greetings fall through.
    if _is_greeting(message) and not _normalize_history(history):
        return _GREETING_REPLY, "dataly-assistant"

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
    prompt = _build_prompt(context, message, history)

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
