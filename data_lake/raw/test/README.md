# Test sample datasets

| File | Rows | Use case |
|------|------|----------|
| `sales.csv` | 1,200 | E-commerce orders — time series, categories, revenue |
| `churn.csv` | 1,100 | Subscription churn — classification, imbalance |

Regenerate:

```bash
cd backend && source .venv/bin/activate
python ../scripts/generate_sample_datasets.py
```

Upload via API:

```bash
curl -X POST http://localhost:8000/api/datasets/upload \
  -F "file=@data_lake/raw/test/sales.csv"
```
