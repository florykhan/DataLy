"""
Phase 2 — Airflow orchestration for dataset processing.

Not required for MVP. The simple worker (pipeline/workers/dataset_worker.py) runs the same steps.
Enable with: docker compose --profile airflow up

Future: replace local Kafka with Amazon Kinesis in cloud deployments (documented only).
"""

# from datetime import datetime, timedelta
# from airflow import DAG
# from airflow.operators.bash import BashOperator

# with DAG(
#     dag_id="dataset_processing",
#     start_date=datetime(2025, 1, 1),
#     schedule=None,
#     catchup=False,
#     tags=["dataly"],
# ) as dag:
#     profile_task = BashOperator(
#         task_id="profile_dataset",
#         bash_command=(
#             "python -m app.pipeline.spark.profile_dataset "
#             "--input {{ params.raw_path }} --output {{ params.profile_path }}"
#         ),
#     )
