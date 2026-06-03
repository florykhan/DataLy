# Data lake (local MVP)

Free local object-store layout. No S3/Azure charges.

| Zone | Path | Contents |
|------|------|----------|
| **raw** | `raw/{dataset_id}/` | Uploaded CSV files |
| **processed** | `processed/{dataset_id}/profile.json` | Profiling output |
| **curated** | `curated/` | Phase 2 — cleaned Parquet/tables |

Configure root via `DATA_LAKE_ROOT` (default `../data_lake` from backend).
