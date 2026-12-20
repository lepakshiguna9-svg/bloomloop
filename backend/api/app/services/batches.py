from __future__ import annotations

from app.auth import CurrentUser
from app.core.errors import Conflict, Unprocessable
from app.core.util import EPS_KG, new_id, round_kg, utcnow
from app.db import ConditionFailed, get_db
from app.domain import OPEN_BATCH_STATUSES
from app.schemas.batches import BatchCreate, BatchUpdate
from app.services import events as event_svc
from app.services.common import ensure_owner, iso, jsonable, load, new_item, parse_iso, save


def with_event(batch: dict, event: dict | None = None) -> dict:
    """Attach the venue/location (stored on the event) for responses."""
    event = event or load("events", batch["event_id"], "Event")
    return {**batch, "venue": event["venue"], "location": event["location"]}


def expire_if_due(batch: dict) -> dict:
    """Lazy expiry: open batches whose deadline has passed stop being allocatable."""
    if batch["status"] in OPEN_BATCH_STATUSES and parse_iso(batch["available_until"]) < utcnow():
        collections = get_db().query("collections", "by_batch", batch["batch_id"])
        batch["status"] = derive_status(batch, collections)
        try:
            batch = save("batches", batch)
        except Conflict:
            batch = load("batches", batch["batch_id"], "Batch")
    return batch


def create(user: CurrentUser, event_id: str, body: BatchCreate) -> dict:
    event = event_svc.get(user, event_id)
    if body.available_until <= utcnow():
        raise Unprocessable("available_until must be in the future")
    data = jsonable(body.model_dump(exclude_none=True))
    data["quantity_kg"] = round_kg(body.quantity_kg)
    item = new_item(
        batch_id=new_id("bat"),
        event_id=event_id,
        owner_id=event["owner_id"],
        **data,
        remaining_kg=data["quantity_kg"],
        status="declared",
    )
    save("batches", item)
    event_svc.refresh_actual_waste(event_id, item)
    return with_event(item, event)


def list_for_event(user: CurrentUser, event_id: str) -> list[dict]:
    event = event_svc.get(user, event_id)
    rows = get_db().query("batches", "by_event", event_id)
    return [with_event(expire_if_due(b), event) for b in rows]


def list_all(status: str | None) -> list[dict]:
    db = get_db()
    rows = db.query("batches", "by_status", status) if status else db.scan("batches")
    events: dict[str, dict] = {}
    out = []
    for b in sorted(rows, key=lambda r: r["created_at"], reverse=True):
        b = expire_if_due(b)
        if status and b["status"] != status:
            continue
        ev = events.setdefault(b["event_id"], load("events", b["event_id"], "Event"))
        out.append(with_event(b, ev))
    return out


def get_owned(user: CurrentUser, batch_id: str) -> dict:
    batch = load("batches", batch_id, "Batch")
    ensure_owner(batch, user, "Batch")
    return expire_if_due(batch)


def update(user: CurrentUser, batch_id: str, body: BatchUpdate) -> dict:
    batch = get_owned(user, batch_id)
    if batch["status"] != "declared" or abs(batch["remaining_kg"] - batch["quantity_kg"]) > EPS_KG:
        raise Conflict("Only unallocated batches can be edited", code="batch_locked")
    changes = jsonable(body.model_dump(exclude_unset=True, exclude_none=True))
    batch.update(changes)
    if parse_iso(batch["available_until"]) <= parse_iso(batch["available_from"]):
        raise Unprocessable("available_until must be after available_from")
    if parse_iso(batch["available_until"]) <= utcnow():
        raise Unprocessable("available_until must be in the future")
    if "quantity_kg" in changes:
        batch["quantity_kg"] = batch["remaining_kg"] = round_kg(changes["quantity_kg"])
    save("batches", batch)
    event_svc.refresh_actual_waste(batch["event_id"], batch)
    return with_event(batch)


def cancel(user: CurrentUser, batch_id: str) -> dict:
    batch = get_owned(user, batch_id)
    if batch["status"] != "declared":
        raise Conflict(f"Batch is '{batch['status']}'; only declared batches can be cancelled", code="batch_locked")
    batch["status"] = "cancelled"
    batch["remaining_kg"] = 0.0
    save("batches", batch)
    event_svc.refresh_actual_waste(batch["event_id"], batch)
    return with_event(batch)


def derive_status(batch: dict, collections: list[dict]) -> str:
    """Batch status from its collections. Once the deadline passes, any
    unplanned remainder is treated as lost and no longer blocks progress."""
    live = [c for c in collections if c["status"] != "cancelled"]
    past_deadline = parse_iso(batch["available_until"]) < utcnow()
    if not live:
        if batch["status"] in ("cancelled", "expired"):
            return batch["status"]
        return "expired" if past_deadline else "declared"
    if batch["remaining_kg"] > EPS_KG and not past_deadline:
        return "partially_allocated"
    if all(c["status"] == "processed" for c in live):
        return "processed"
    if all(c["status"] in ("collected", "delivered", "processed") for c in live):
        return "collected"
    return "allocated"


def refresh_status(batch_id: str, *, restore_kg: float = 0.0, changed: dict | None = None) -> None:
    """Recompute status from collections; optionally give back kg from a cancelled collection.

    `changed` is the collection that was just written. DynamoDB GSI reads are
    eventually consistent, so it is merged over the index results.
    """
    for _ in range(3):
        batch = load("batches", batch_id, "Batch")
        if restore_kg:
            batch["remaining_kg"] = round_kg(min(batch["quantity_kg"], batch["remaining_kg"] + restore_kg))
        by_id = {c["collection_id"]: c for c in get_db().query("collections", "by_batch", batch_id)}
        if changed:
            by_id[changed["collection_id"]] = changed
        collections = list(by_id.values())
        new_status = derive_status(batch, collections)
        if new_status == batch["status"] and not restore_kg:
            return
        batch["status"] = new_status
        batch["updated_at"] = iso()
        try:
            batch["version"] = get_db().write("batches", batch)
            return
        except ConditionFailed:
            continue
    raise Conflict("Could not update batch status; retry", code="concurrent_update")
