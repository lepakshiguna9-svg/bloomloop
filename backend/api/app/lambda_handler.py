"""AWS Lambda entry point.

- API Gateway HTTP API events -> FastAPI via Mangum.
- EventBridge Scheduler events ({"source": "bloomloop.scheduler"}) -> app.jobs.run_scheduled().
"""
from __future__ import annotations

from mangum import Mangum

from app.main import app

_asgi = Mangum(app, lifespan="off")
SCHEDULER_SOURCES = {"bloomloop.scheduler", "aws.events", "aws.scheduler"}


def handler(event, context):
    if isinstance(event, dict) and event.get("source") in SCHEDULER_SOURCES:
        from app.jobs import run_scheduled

        return run_scheduled()
    return _asgi(event, context)
