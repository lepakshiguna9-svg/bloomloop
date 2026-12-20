"""Helpers shared by services: loading with 404, timestamps, versioned saves."""
from __future__ import annotations

from datetime import date, datetime, timezone

from app.auth import CurrentUser
from app.core.errors import Conflict, NotFound
from app.core.util import utcnow
from app.db import ConditionFailed, get_db


def iso(dt: datetime | None = None) -> str:
    dt = dt or utcnow()
    return dt.astimezone(timezone.utc).replace(microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_iso(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def jsonable(value):
    """Convert datetimes/dates/tuples from Pydantic dumps into storable primitives."""
    if isinstance(value, datetime):
        return iso(value)
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: jsonable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [jsonable(v) for v in value]
    return value


def load(table: str, key: str, what: str) -> dict:
    item = get_db().get(table, key)
    if not item:
        raise NotFound(f"{what} not found")
    return item


def new_item(**fields) -> dict:
    now = iso()
    return {**fields, "created_at": now, "updated_at": now, "version": 0}


def save(table: str, item: dict) -> dict:
    """Versioned write; raises 409 if someone else changed the item meanwhile."""
    item["updated_at"] = iso()
    try:
        item["version"] = get_db().write(table, item)
    except ConditionFailed as exc:
        raise Conflict("The resource was modified concurrently; reload and retry", code="concurrent_update") from exc
    return item


def ensure_owner(item: dict, user: CurrentUser, what: str, owner_field: str = "owner_id") -> None:
    """Non-owners get 404 (not 403) so ids can't be probed."""
    if not user.is_admin and item.get(owner_field) != user.user_id:
        raise NotFound(f"{what} not found")


def history(status: str, by: str, note: str | None = None) -> dict:
    entry = {"status": status, "at": iso(), "by": by}
    if note:
        entry["note"] = note
    return entry
