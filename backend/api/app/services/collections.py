"""BloomCollect + BloomTrace — pickup lifecycle, evidence, and recycler intake.

Status flow (each step appends to `history`):
  pending_assignment --claim/assign--> scheduled --collect(+pickup photo)--> collected
  collected --deliver(+intake photo, recycler)--> delivered --recovery record--> processed
  pending_assignment|scheduled --cancel(admin)--> cancelled  (returns kg to batch and partner)
"""
from __future__ import annotations

from app.auth import CurrentUser
from app.config import get_settings
from app.core.errors import Conflict, Forbidden, InvalidTransition, NotFound, Unprocessable
from app.core.util import EPS_KG, haversine_km, new_id, round_kg
from app.db import ConditionFailed, Write, get_db
from app.domain import EVENT_ROLES, EVIDENCE_CONTENT_TYPES
from app.schemas.collections import (
    AssignRequest,
    CancelRequest,
    CollectRequest,
    DeliverRequest,
    ScheduleRequest,
    UploadUrlRequest,
)
from app.services import batches as batch_svc
from app.services import notify
from app.services.common import history, iso, load, parse_iso, save
from app.services.partners import my_collector
from app.storage import content_matches, get_store

MAX_EVIDENCE = 30


# --- Access ------------------------------------------------------------------

def participant_roles(c: dict, user: CurrentUser) -> set[str]:
    roles = set()
    if user.is_admin:
        roles.add("admin")
    if c.get("organizer_id") == user.user_id:
        roles.add("organizer")
    if c.get("partner_owner_id") == user.user_id:
        roles.add("recycler")
    if c.get("collector_owner_id") == user.user_id:
        roles.add("collector")
    return roles


def _claimable_by(c: dict, collector: dict) -> bool:
    if c["status"] != "pending_assignment" or not collector.get("is_available", True):
        return False
    if not collector.get("is_verified"):  # unvetted collectors can't see, claim or be auto-assigned pickups
        return False
    if collector["vehicle_capacity_kg"] + EPS_KG < c["quantity_kg"]:
        return False
    p, b = c["pickup_location"], collector["base_location"]
    return haversine_km(p["lat"], p["lon"], b["lat"], b["lon"]) <= collector["service_radius_km"]


def get_visible(user: CurrentUser, collection_id: str) -> dict:
    c = load("collections", collection_id, "Collection")
    if participant_roles(c, user):
        return c
    if user.role == "collector":
        me = my_collector(user)
        if me and _claimable_by(c, me):
            return c
    raise NotFound("Collection not found")


def require(c: dict, user: CurrentUser, *roles: str) -> None:
    if not participant_roles(c, user) & (set(roles) | {"admin"}):
        raise Forbidden(f"Only the {' or '.join(roles)} on this collection (or an admin) can do this")


def list_for(user: CurrentUser, status: str | None = None) -> list[dict]:
    db = get_db()
    if user.is_admin:
        rows = db.query("collections", "by_status", status) if status else db.scan("collections")
    elif user.role in EVENT_ROLES:
        rows = [c for e in db.query("events", "by_owner", user.user_id) for c in db.query("collections", "by_event", e["event_id"])]
    elif user.role == "recycler":
        rows = [c for p in db.query("partners", "by_owner", user.user_id) for c in db.query("collections", "by_partner", p["partner_id"])]
    elif user.role == "collector":
        me = my_collector(user)
        rows = []
        if me:
            rows = db.query("collections", "by_collector", me["collector_id"])
            rows += [c for c in db.query("collections", "by_status", "pending_assignment") if _claimable_by(c, me)]
    else:
        rows = []
    if status:
        rows = [c for c in rows if c["status"] == status]
    return sorted(rows, key=lambda c: c["window_start"])


# --- Helpers -----------------------------------------------------------------

def _transition(c: dict, allowed_from: tuple[str, ...], to: str, user: CurrentUser, note: str | None = None) -> None:
    if c["status"] not in allowed_from:
        raise InvalidTransition(f"Collection is '{c['status']}'; cannot move to '{to}'")
    c["status"] = to
    c.setdefault("history", []).append(history(to, user.user_id, note))


def _adjust_collector(collector: dict, delta: int) -> dict:
    collector["active_collections"] = max(0, int(collector.get("active_collections", 0)) + delta)
    collector["updated_at"] = iso()
    return collector


def _confirm_evidence(c: dict, evidence_ids: list[str], stage: str) -> None:
    by_id = {e["evidence_id"]: e for e in c.get("evidence", [])}
    store = get_store()
    for eid in evidence_ids:
        e = by_id.get(eid)
        if not e or e["stage"] != stage:
            raise Unprocessable(f"Evidence {eid} is not a '{stage}' upload for this collection")
        if not e.get("confirmed"):
            if not store.exists(e["key"]):
                raise Unprocessable(f"Evidence {eid} has not been uploaded yet")
            if not content_matches(e["content_type"], store.read_head(e["key"])):
                raise Unprocessable(
                    f"Evidence {eid} content does not match its declared type {e['content_type']}",
                    code="evidence_content_mismatch",
                )
            e["confirmed"] = True


def view(c: dict) -> dict:
    """Response shape: adds short-lived view URLs, hides internal keys."""
    store = get_store()
    evidence = []
    for e in c.get("evidence", []):
        out = {k: v for k, v in e.items() if k != "key"}
        out["view_url"] = store.view_url(e["key"]) if e.get("confirmed") else None
        evidence.append(out)
    first_pickup = next((e for e in evidence if e["stage"] == "pickup" and e["confirmed"]), None)
    return {**c, "evidence": evidence, "evidence_url": first_pickup["view_url"] if first_pickup else None}


def _write(writes: list[Write]) -> list[int]:
    try:
        return get_db().transact(writes)
    except ConditionFailed as exc:
        raise Conflict("The collection changed while you were updating it; reload and retry", code="concurrent_update") from exc


def _save_with_collector(c: dict, collector: dict | None) -> dict:
    c["updated_at"] = iso()
    writes = [Write("collections", c)] + ([Write("collectors", collector)] if collector else [])
    c["version"] = _write(writes)[0]
    return c


def _notify(c: dict, event_type: str, subject: str) -> None:
    notify.publish(
        event_type,
        subject,
        {
            "collection_id": c["collection_id"],
            "status": c["status"],
            "quantity_kg": c["quantity_kg"],
            "event_id": c["event_id"],
            "partner_id": c["partner_id"],
            "collector_id": c.get("collector_id"),
        },
    )


# --- Assignment --------------------------------------------------------------

def pick_collector(pickup_location: dict, quantity_kg: float, collectors: list[dict]) -> dict | None:
    """Greedy: available, big enough, in range; least busy first, then nearest."""
    probe = {"status": "pending_assignment", "quantity_kg": quantity_kg, "pickup_location": pickup_location}
    candidates = [c for c in collectors if _claimable_by(probe, c)]
    if not candidates:
        return None
    return min(
        candidates,
        key=lambda c: (
            c.get("active_collections", 0),
            haversine_km(pickup_location["lat"], pickup_location["lon"], c["base_location"]["lat"], c["base_location"]["lon"]),
        ),
    )


def claim(user: CurrentUser, collection_id: str) -> dict:
    me = my_collector(user)
    if not me:
        raise Forbidden("Create a collector profile first (POST /v1/collectors)", code="collector_profile_missing")
    c = get_visible(user, collection_id)
    if not _claimable_by(c, me):
        raise InvalidTransition("This collection is not claimable by you (status, capacity or range)")
    _transition(c, ("pending_assignment",), "scheduled", user, "claimed")
    c["collector_id"], c["collector_owner_id"] = me["collector_id"], me["owner_id"]
    _save_with_collector(c, _adjust_collector(me, +1))
    _notify(c, "collection.scheduled", "Collection claimed by collector")
    return view(c)


def assign(user: CurrentUser, collection_id: str, body: AssignRequest) -> dict:
    c = load("collections", collection_id, "Collection")
    new = load("collectors", body.collector_id, "Collector")
    if c["status"] not in ("pending_assignment", "scheduled"):
        raise InvalidTransition(f"Collection is '{c['status']}'; cannot reassign")
    if not new.get("is_verified"):
        raise Unprocessable("Collector is not verified yet (POST /v1/collectors/{id}/verify)", code="collector_not_verified")
    if new["vehicle_capacity_kg"] + EPS_KG < c["quantity_kg"]:
        raise Unprocessable("Collector vehicle capacity is smaller than this collection")
    old_id = c.get("collector_id")
    if old_id == new["collector_id"]:
        return view(c)
    writes_extra: list[dict] = [_adjust_collector(new, +1)]
    if old_id:
        writes_extra.append(_adjust_collector(load("collectors", old_id, "Collector"), -1))
    note = f"assigned by admin (was {old_id})" if old_id else "assigned by admin"
    c["status"] = "scheduled"
    c.setdefault("history", []).append(history("scheduled", user.user_id, note))
    c["collector_id"], c["collector_owner_id"] = new["collector_id"], new["owner_id"]
    c["updated_at"] = iso()
    c["version"] = _write([Write("collections", c)] + [Write("collectors", x) for x in writes_extra])[0]
    _notify(c, "collection.scheduled", "Collection assigned to collector")
    return view(c)


def schedule(user: CurrentUser, collection_id: str, body: ScheduleRequest) -> dict:
    c = get_visible(user, collection_id)
    require(c, user, "collector")
    if c["status"] != "scheduled":
        raise InvalidTransition(f"Collection is '{c['status']}'; pickup time can only be set while scheduled")
    if not (parse_iso(c["window_start"]) <= body.pickup_time <= parse_iso(c["window_end"])):
        raise Unprocessable(f"pickup_time must be between {c['window_start']} and {c['window_end']}")
    c["pickup_time"] = iso(body.pickup_time)
    c["history"].append(history("scheduled", user.user_id, f"pickup time set to {c['pickup_time']}"))
    save("collections", c)
    return view(c)


# --- Evidence ----------------------------------------------------------------

STAGE_RULES = {
    # stage: (allowed role on the collection, collection status required)
    "pickup": ("collector", "scheduled"),
    "intake": ("recycler", "collected"),
    "processing": ("recycler", "delivered"),
}


def create_upload(user: CurrentUser, collection_id: str, body: UploadUrlRequest) -> dict:
    c = get_visible(user, collection_id)
    role, status = STAGE_RULES[body.stage]
    require(c, user, role)
    if c["status"] != status:
        raise InvalidTransition(f"'{body.stage}' evidence can only be uploaded while the collection is '{status}'")
    if len(c.get("evidence", [])) >= MAX_EVIDENCE:
        raise Conflict("Evidence limit reached for this collection", code="evidence_limit")
    evidence_id = new_id("evd")
    key = f"evidence/{collection_id}/{body.stage}/{evidence_id}.{EVIDENCE_CONTENT_TYPES[body.content_type]}"
    url, fields = get_store().presign_upload(key, body.content_type)
    c.setdefault("evidence", []).append(
        {
            "evidence_id": evidence_id,
            "stage": body.stage,
            "key": key,
            "content_type": body.content_type,
            "uploaded_by": user.user_id,
            "created_at": iso(),
            "confirmed": False,
        }
    )
    save("collections", c)
    s = get_settings()
    return {
        "evidence_id": evidence_id,
        "url": url,
        "fields": fields,
        "expires_in": s.upload_url_ttl_seconds,
        "max_bytes": s.evidence_max_bytes,
    }


# --- Status steps ------------------------------------------------------------

def collect(user: CurrentUser, collection_id: str, body: CollectRequest) -> dict:
    c = get_visible(user, collection_id)
    require(c, user, "collector")
    if body.collected_kg > c["quantity_kg"] * 1.5:
        raise Unprocessable("collected_kg is more than 150% of the planned quantity; check the weight")
    _transition(c, ("scheduled",), "collected", user, body.note)
    _confirm_evidence(c, body.evidence_ids, "pickup")
    c["collected_kg"] = round_kg(body.collected_kg)
    c["collected_at"] = iso()
    save("collections", c)
    batch_svc.refresh_status(c["batch_id"], changed=c)
    _notify(c, "collection.collected", "Floral waste collected")
    return view(c)


def deliver(user: CurrentUser, collection_id: str, body: DeliverRequest) -> dict:
    c = get_visible(user, collection_id)
    require(c, user, "recycler")
    if body.received_kg > (c.get("collected_kg") or c["quantity_kg"]) * 1.05:
        raise Unprocessable("received_kg exceeds the collected weight by more than 5%")
    _transition(c, ("collected",), "delivered", user, body.note)
    _confirm_evidence(c, body.evidence_ids, "intake")
    c["received_kg"] = round_kg(body.received_kg)
    c["delivered_at"] = iso()
    collector = load("collectors", c["collector_id"], "Collector") if c.get("collector_id") else None
    _save_with_collector(c, _adjust_collector(collector, -1) if collector else None)
    batch_svc.refresh_status(c["batch_id"], changed=c)
    _notify(c, "collection.delivered", "Recycler confirmed intake")
    return view(c)


def cancel(user: CurrentUser, collection_id: str, body: CancelRequest) -> dict:
    c = load("collections", collection_id, "Collection")
    _transition(c, ("pending_assignment", "scheduled"), "cancelled", user, body.reason)
    partner = load("partners", c["partner_id"], "Partner")
    partner["available_capacity_kg"] = round_kg(
        min(partner["capacity_kg"], partner["available_capacity_kg"] + c["quantity_kg"])
    )
    partner["updated_at"] = iso()
    writes = [Write("collections", c), Write("partners", partner)]
    if c.get("collector_id"):
        writes.append(Write("collectors", _adjust_collector(load("collectors", c["collector_id"], "Collector"), -1)))
    c["updated_at"] = iso()
    c["version"] = _write(writes)[0]
    batch_svc.refresh_status(c["batch_id"], restore_kg=c["quantity_kg"], changed=c)
    _notify(c, "collection.cancelled", "Collection cancelled")
    return view(c)
