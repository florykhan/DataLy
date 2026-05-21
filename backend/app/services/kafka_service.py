"""
Kafka event publishing for dataset.uploaded.

Local MVP: kafka-python → Docker Compose Kafka.
Future cloud equivalent: Amazon Kinesis (not used in MVP — no paid AWS).
"""

import json
from datetime import datetime, timezone
from typing import Any

from app.core.config import settings
from app.utils.logging import get_logger

logger = get_logger(__name__)


def publish_dataset_uploaded(
    dataset_id: str,
    file_path: str,
    user_id: str,
) -> bool:
    """
    Publish ingestion event. Returns True if sent, False if Kafka disabled/unavailable.
    """
    if not settings.KAFKA_ENABLED:
        logger.info("Kafka disabled; skipping publish for dataset %s", dataset_id)
        return False

    event: dict[str, Any] = {
        "dataset_id": dataset_id,
        "file_path": file_path,
        "user_id": user_id,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        from kafka import KafkaProducer

        producer = KafkaProducer(
            bootstrap_servers=settings.KAFKA_BOOTSTRAP_SERVERS,
            value_serializer=lambda v: json.dumps(v).encode("utf-8"),
            acks="all",
            retries=2,
            request_timeout_ms=5000,
        )
        producer.send(settings.KAFKA_TOPIC_DATASET_UPLOADED, event)
        producer.flush(timeout=5)
        producer.close()
        logger.info("Published dataset.uploaded for %s", dataset_id)
        return True
    except Exception as exc:
        logger.warning("Kafka publish failed (worker may use inline processing): %s", exc)
        return False
