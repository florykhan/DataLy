# Pipeline

| Path | Role |
|------|------|
| `spark/` | Batch profiling (PySpark + pandas fallback) |
| `workers/` | **MVP** — consumes events or inline processing |
| `airflow/dags/` | **Phase 2** — orchestration skeleton |

Airflow is not required to run the system.
