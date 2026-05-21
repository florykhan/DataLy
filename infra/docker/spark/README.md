# Apache Spark (local / Phase 2)

MVP runs PySpark in `local[*]` mode inside the API worker process, with **pandas fallback** if Spark is unavailable.

Phase 2 options:

- Spark standalone container in Compose
- Databricks Connect / EMR for cloud batch jobs

Entry point: `app/pipeline/spark/profile_dataset.py`
