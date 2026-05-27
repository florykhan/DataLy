"""
Pipeline runner - orchestrates profiler + chart recommendations.
Called from app/jobs/ after a file is stored.
"""

from typing import Any

from app.pipeline.charts import recommend_charts
from app.pipeline.profiler import profile_csv


def run_profile_pipeline(file_path: str) -> dict[str, Any]:
    profile = profile_csv(file_path)
    profile["chart_recommendations"] = recommend_charts(profile)
    return profile
