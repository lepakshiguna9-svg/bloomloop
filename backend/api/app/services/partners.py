"""Recovery partners (recyclers / processors) and collection partners."""
from __future__ import annotations

from app.auth import CurrentUser
from app.core.errors import Conflict, Unprocessable
from app.core.util import new_id, round_kg
from app.db import get_db
from app.schemas.partners import (
    CollectorCreate,
    CollectorUpdate,
    PartnerCreate,
    PartnerUpdate,
    VerificationUpdate,
)
from app.services import notify
from app.services.common import ensure_owner, iso, jsonable, load, new_item, save

# Changing any of these after approval sends the registration back for admin review.
PARTNER_IDENTITY_FIELDS = ("name", "partner_type", "address", "service_area")
COLLECTOR_IDENTITY_FIELDS = ("name", "base_location")
PRIVATE_PARTNER_FIELDS = ("owner_id", "contact_phone", "verified_by", "verification_note")


def _apply_verification(item: dict, user: CurrentUser, body: VerificationUpdate) -> None:
    item["is_verified"] = body.verified
    item["verified_by"] = user.user_id
    item["verified_at"] = iso()
    item["verification_note"] = body.note


def _reset_if_identity_changed(item: dict, changes: dict, fields: tuple[str, ...], user: CurrentUser) -> None:
    if not user.is_admin and item.get("is_verified") and any(
        f in changes and changes[f] != item.get(f) for f in fields
    ):
        item["is_verified"] = False
        item["verification_note"] = "re-verification required after profile change"


# --- Recovery partners -------------------------------------------------------

def create_partner(user: CurrentUser, body: PartnerCreate) -> dict:
    item = new_item(
        partner_id=new_id("par"),
        owner_id=user.user_id,
        **jsonable(body.model_dump(exclude_none=True)),
        is_verified=False,
    )
    save("partners", item)
    notify.publish("partner.registered", "New recovery partner awaiting verification",
                   {"partner_id": item["partner_id"], "name": item["name"], "partner_type": item["partner_type"]})
    return item


def public_view(partner: dict, user: CurrentUser) -> dict:
    """Owners and admins see everything; others don't see owner id, phone or review notes."""
    if user.is_admin or partner["owner_id"] == user.user_id:
        return partner
    return {k: v for k, v in partner.items() if k not in PRIVATE_PARTNER_FIELDS}


def verify_partner(user: CurrentUser, partner_id: str, body: VerificationUpdate) -> dict:
    partner = load("partners", partner_id, "Partner")
    _apply_verification(partner, user, body)
    return save("partners", partner)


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
    changes = jsonable(body.model_dump(exclude_unset=True, exclude_none=True))
    _reset_if_identity_changed(partner, changes, PARTNER_IDENTITY_FIELDS, user)
    partner.update(changes)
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
        is_verified=False,
    )
    save("collectors", item)
    notify.publish("collector.registered", "New collection partner awaiting verification",
                   {"collector_id": item["collector_id"], "name": item["name"]})
    return item


def list_collectors() -> list[dict]:
    return sorted(get_db().scan("collectors"), key=lambda c: c["created_at"])


def get_collector(user: CurrentUser, collector_id: str) -> dict:
    c = load("collectors", collector_id, "Collector")
    ensure_owner(c, user, "Collector")
    return c


def update_collector(user: CurrentUser, collector_id: str, body: CollectorUpdate) -> dict:
    c = get_collector(user, collector_id)
    changes = jsonable(body.model_dump(exclude_unset=True, exclude_none=True))
    _reset_if_identity_changed(c, changes, COLLECTOR_IDENTITY_FIELDS, user)
    c.update(changes)
    return save("collectors", c)


def verify_collector(user: CurrentUser, collector_id: str, body: VerificationUpdate) -> dict:
    c = load("collectors", collector_id, "Collector")
    _apply_verification(c, user, body)
    return save("collectors", c)
