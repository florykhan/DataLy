import re
from pathlib import Path


def safe_filename(name: str) -> str:
    """Sanitize uploaded filename for local storage."""
    base = Path(name).name
    return re.sub(r"[^\w.\-]", "_", base) or "upload.csv"
