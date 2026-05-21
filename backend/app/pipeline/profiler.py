"""
Dataset profiler — column types, nulls, numeric summaries, preview rows.
Implement with pandas; return a serializable dict for DB storage.
"""

from typing import Any


def profile_csv(file_path: str) -> dict[str, Any]:
    """
    Placeholder profiler. Replace with pandas-based implementation.

    Returns:
        {
            "row_count": int,
            "columns": [...],
            "summary_stats": {...},
            "preview": [...],
        }
    """
    return {
        "row_count": 0,
        "columns": [],
        "summary_stats": {},
        "preview": [],
        "message": "Profiler not implemented",
        "source_path": file_path,
    }
