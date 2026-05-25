# Pipeline package — import submodules directly to avoid circular imports when
# running: python -m app.pipeline.spark.profile_dataset

__all__ = ["run_profile", "process_dataset"]


def run_profile(*args, **kwargs):
    from app.pipeline.spark.profile_dataset import run_profile as _run

    return _run(*args, **kwargs)


def process_dataset(*args, **kwargs):
    from app.pipeline.workers.dataset_worker import process_dataset as _process

    return _process(*args, **kwargs)
