# Pipeline (Developer 1)

Python data processing: load CSV, infer types, missing values, summary statistics, chart recommendations.

Invoked by jobs after upload-not by the frontend. Output is JSON persisted via services/DB.

- `profiler.py` - core profiling logic
- `charts.py` - chart recommendation rules
- `runner.py` - entrypoint called from job worker
