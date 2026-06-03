# Kafka (local)

Docker Compose service `kafka` + `zookeeper` (profile `kafka`).

- **Topic (MVP):** `dataset.uploaded`
- **Producer:** `app/services/kafka_service.py`
- **Consumer:** `app/pipeline/workers/dataset_worker.py consume`

## Future cloud equivalent

**Amazon Kinesis** — event streaming on AWS. Not used in MVP (paid). Document and swap producer implementation when deploying to AWS.

```bash
docker compose --profile kafka up -d zookeeper kafka
```
