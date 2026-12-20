"""Scheduled work, triggered by an EventBridge rule invoking the same Lambda.

- Expire open batches whose deadline has passed.
- If AUTO_ALLOCATE=true, commit an allocation run for open batches.
"""
from __future__ import annotations

import logging

from app.config import get_settings
from app.db import get_db
from app.domain import OPEN_BATCH_STATUSES
from app.services import allocation
from app.services import batches as batch_svc

log = logging.getLogger("bloomloop.jobs")
SYSTEM_USER = "system:scheduler"


def run_scheduled() -> dict:
    db = get_db()
    expired = 0
    for status in OPEN_BATCH_STATUSES:
        for b in db.query("batches", "by_status", status):
            if batch_svc.expire_if_due(b)["status"] not in OPEN_BATCH_STATUSES:
                expired += 1
    result: dict = {"expired_batches": expired}
    if get_settings().auto_allocate:
        run = allocation.run(SYSTEM_USER, "commit")
        result.update(run_id=run["run_id"], collections=len(run["collection_ids"]), conflicts=len(run["conflicts"]))
    log.info("scheduled job finished", extra={"fields": result})
    return result
