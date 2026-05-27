"""
Job worker placeholders.
Future: Redis queue consumer that calls run_profile_pipeline and updates Dataset status.
"""

from app.pipeline.runner import run_profile_pipeline


def enqueue_profile_job(dataset_id: str, file_path: str) -> None:
    """Placeholder - push to Redis/Celery."""
    # TODO: async queue
    _ = dataset_id
    _ = file_path


def run_profile_job(dataset_id: str, file_path: str) -> dict:
    """Synchronous dev helper until queue exists."""
    result = run_profile_pipeline(file_path)
    result["dataset_id"] = dataset_id
    return result
