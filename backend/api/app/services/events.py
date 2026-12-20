from __future__ import annotations

from app.auth import CurrentUser
from app.core.errors import Conflict
from app.core.util import round_kg
from app.db import get_db
from app.schemas.events import EventCreate, EventUpdate
from app.services import forecast
from app.services.common import ensure_owner, jsonable, load, new_item, save
from app.core.util import new_id


def create(user: CurrentUser, body: EventCreate) -> dict:
    data = jsonable(body.model_dump(exclude_none=True))
    fc = forecast.estimate(body.guest_count, data["decor"])
    item = new_item(
        event_id=new_id("evt"),
        owner_id=user.user_id,
        **data,
        forecast=fc,
        estimated_waste_kg=fc["estimated_waste_kg"],
        actual_waste_kg=0.0,
        status="planned",
    )
    return save("events", item)


def list_for(user: CurrentUser) -> list[dict]:
    if user.is_admin:
        return sorted(get_db().scan("events"), key=lambda e: e["date"], reverse=True)
    return get_db().query("events", "by_owner", user.user_id, descending=True)


def get(user: CurrentUser, event_id: str) -> dict:
    event = load("events", event_id, "Event")
    ensure_owner(event, user, "Event")
    return event


def update(user: CurrentUser, event_id: str, body: EventUpdate) -> dict:
    event = get(user, event_id)
    changes = jsonable(body.model_dump(exclude_unset=True, exclude_none=True))
    if ("location" in changes or "venue" in changes) and get_db().query("collections", "by_event", event_id):
        raise Conflict("Venue/location cannot change after collections have been planned", code="event_locked")
    event.update(changes)
    if "guest_count" in changes or "decor" in changes:
        event["forecast"] = forecast.estimate(event["guest_count"], event["decor"])
        event["estimated_waste_kg"] = event["forecast"]["estimated_waste_kg"]
    return save("events", event)


def refresh_actual_waste(event_id: str, changed: dict | None = None) -> None:
    """actual_waste_kg = total declared across non-cancelled batches.

    DynamoDB GSI reads are eventually consistent, so the batch that was just
    written (`changed`) may be missing or stale in the index; merge it in.
    """
    event = load("events", event_id, "Event")
    by_id = {b["batch_id"]: b for b in get_db().query("batches", "by_event", event_id)}
    if changed:
        by_id[changed["batch_id"]] = changed
    batches = list(by_id.values())
    total = round_kg(sum(b["quantity_kg"] for b in batches if b["status"] != "cancelled"))
    event["actual_waste_kg"] = total
    event["status"] = "waste_declared" if total > 0 else "planned"
    save("events", event)
