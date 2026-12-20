"""Recovery records — what the recycler actually did with delivered waste."""
from __future__ import annotations

from app.auth import CurrentUser
from app.core.errors import Conflict, Unprocessable
from app.core.util import EPS_KG, new_id, round_kg
from app.db import Write, get_db
from app.domain import EVENT_ROLES
from app.schemas.collections import RecoveryCreate, VerifyRequest
from app.services import batches as batch_svc
from app.services import notify
from app.services.collections import _confirm_evidence, _transition, _write, get_visible, require
from app.services.common import iso, load, new_item, save
from app.core.errors import NotFound


def create(user: CurrentUser, collection_id: str, body: RecoveryCreate) -> dict:
    c = get_visible(user, collection_id)
    require(c, user, "recycler")
    if c.get("recovery_id"):
        raise Conflict("A recovery record already exists for this collection", code="recovery_exists")
    _transition(c, ("delivered",), "processed", user, f"{body.output_type}: {body.processed_kg} kg")
    if body.processed_kg > (c.get("received_kg") or 0) + EPS_KG:
        raise Unprocessable("processed_kg cannot exceed the received weight")
    if body.evidence_ids:
        _confirm_evidence(c, body.evidence_ids, "processing")
    record = new_item(
        recovery_id=new_id("rec"),
        collection_id=collection_id,
        batch_id=c["batch_id"],
        event_id=c["event_id"],
        partner_id=c["partner_id"],
        organizer_id=c["organizer_id"],
        partner_owner_id=c["partner_owner_id"],
        processed_kg=round_kg(body.processed_kg),
        output_type=body.output_type,
        output_quantity_kg=body.output_quantity_kg,
        evidence_ids=body.evidence_ids,
        notes=body.notes,
        verified=False,
        created_by=user.user_id,
    )
    c["recovery_id"] = record["recovery_id"]
    c["updated_at"] = iso()
    versions = _write([Write("collections", c), Write("recovery_records", record)])
    record["version"] = versions[1]
    batch_svc.refresh_status(c["batch_id"], changed=c)
    notify.publish(
        "recovery.recorded",
        "Floral waste processed",
        {"recovery_id": record["recovery_id"], "collection_id": collection_id, "processed_kg": record["processed_kg"],
         "output_type": record["output_type"]},
    )
    return record


def _visible(record: dict, user: CurrentUser) -> bool:
    return user.is_admin or user.user_id in (record.get("organizer_id"), record.get("partner_owner_id"))


def get(user: CurrentUser, recovery_id: str) -> dict:
    record = load("recovery_records", recovery_id, "Recovery record")
    if not _visible(record, user):
        raise NotFound("Recovery record not found")
    return record


def list_for(user: CurrentUser) -> list[dict]:
    db = get_db()
    if user.is_admin:
        rows = db.scan("recovery_records")
    elif user.role == "recycler":
        rows = [r for p in db.query("partners", "by_owner", user.user_id) for r in db.query("recovery_records", "by_partner", p["partner_id"])]
    elif user.role in EVENT_ROLES:
        rows = [r for r in db.scan("recovery_records") if r.get("organizer_id") == user.user_id]
    else:
        rows = []
    return sorted(rows, key=lambda r: r["created_at"], reverse=True)


def verify(user: CurrentUser, recovery_id: str, body: VerifyRequest) -> dict:
    record = load("recovery_records", recovery_id, "Recovery record")
    record["verified"] = body.verified
    record["verified_by"] = user.user_id
    record["verified_at"] = iso()
    record["verification_note"] = body.note
    return save("recovery_records", record)
