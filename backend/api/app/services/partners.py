"""Recovery partners (recyclers / processors) and collection partners."""
from __future__ import annotations

from app.auth import CurrentUser
from app.core.errors import Conflict, Unprocessable
from app.core.util import new_id, round_kg
from app.db import get_db
from app.schemas.partners import CollectorCreate, CollectorUpdate, PartnerCreate, PartnerUpdate
from app.services.common import ensure_owner, jsonable, load, new_item, save


# --- Recovery partners -------------------------------------------------------

def create_partner(user: CurrentUser, body: PartnerCreate) -> dict:
    item = new_item(partner_id=new_id("par"), owner_id=user.user_id, **jsonable(body.model_dump(exclude_none=True)))
    return save("partners", item)


def public_view(partner: dict, user: CurrentUser) -> dict:
    if user.is_admin or partner["owner_id"] == user.user_id:
        return partner
    return {k: v for k, v in partner.items() if k != "contact_phone"}


def list_partners(user: CurrentUser, mine: bool = False) -> list[dict]:
    db = get_db()
    rows = db.query("partners", "by_owner", user.user_id) if mine else db.scan("partners")
    rows.sort(key=lambda p: p["created_at"])
    return [public_view(p, user) for p in rows]


def get_partner(user: CurrentUser, partner_id: str) -> dict:
    return public_view(load("partners", partner_id, "Partner"), user)


def update_partner(user: CurrentUser, partner_id: str, body: PartnerUpdate) -> dict:
    partner = load("partners", partner_id, "Partner")
    ensure_owner(partner, user, "Partner")
    partner.update(jsonable(body.model_dump(exclude_unset=True, exclude_none=True)))
    if partner["available_capacity_kg"] > partner["capacity_kg"]:
        raise Unprocessable("available_capacity_kg cannot exceed capacity_kg")
    partner["available_capacity_kg"] = round_kg(partner["available_capacity_kg"])
    return save("partners", partner)


# --- Collection partners -----------------------------------------------------

def my_collector(user: CurrentUser) -> dict | None:
    """Find via GSI, then re-read by primary key: GSI copies can be stale, and
    callers write this item back with a version check."""
    rows = get_db().query("collectors", "by_owner", user.user_id)
    return get_db().get("collectors", rows[0]["collector_id"]) if rows else None


def create_collector(user: CurrentUser, body: CollectorCreate) -> dict:
    if my_collector(user):
        raise Conflict("You already have a collector profile", code="collector_exists")
    item = new_item(
        collector_id=new_id("cop"),
        owner_id=user.user_id,
        **jsonable(body.model_dump(exclude_none=True)),
        active_collections=0,
    )
    return save("collectors", item)


def list_collectors() -> list[dict]:
    return sorted(get_db().scan("collectors"), key=lambda c: c["created_at"])


def get_collector(user: CurrentUser, collector_id: str) -> dict:
    c = load("collectors", collector_id, "Collector")
    ensure_owner(c, user, "Collector")
    return c


def update_collector(user: CurrentUser, collector_id: str, body: CollectorUpdate) -> dict:
    c = get_collector(user, collector_id)
    c.update(jsonable(body.model_dump(exclude_unset=True, exclude_none=True)))
    return save("collectors", c)
