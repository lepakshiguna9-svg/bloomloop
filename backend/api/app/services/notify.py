"""Notifications. Local: structured log line. AWS: SNS topic (email/SMS subscribers).

Failures are logged and swallowed: a notification must never break a business write.
"""
from __future__ import annotations

import json
import logging
from functools import lru_cache

from app.config import get_settings

log = logging.getLogger("bloomloop.notify")


@lru_cache
def _sns():
    import boto3

    return boto3.client("sns", region_name=get_settings().aws_region)


def publish(event_type: str, subject: str, payload: dict) -> None:
    s = get_settings()
    log.info("notification", extra={"fields": {"event_type": event_type, "subject": subject, **payload}})
    if s.notify_backend != "sns":
        return
    try:
        _sns().publish(
            TopicArn=s.notify_topic_arn,
            Subject=f"[BloomLoop] {subject}"[:100],
            Message=json.dumps({"event_type": event_type, **payload}, indent=2, default=str),
            MessageAttributes={"event_type": {"DataType": "String", "StringValue": event_type}},
        )
    except Exception:  # noqa: BLE001
        log.exception("sns publish failed", extra={"fields": {"event_type": event_type}})
