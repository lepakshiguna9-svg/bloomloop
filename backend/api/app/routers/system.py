from __future__ import annotations

from fastapi import APIRouter

from app.config import get_settings
from app.domain import CONDITIONS, FLOWER_TYPES, PARTNER_TYPES, SELF_SERVICE_ROLES
from app.schemas.collections import RecoveryCreate
from app.services.engine import engine_available
from app.services.forecast import ITEM_KG, PER_GUEST_KG

router = APIRouter(tags=["system"])


@router.get("/health")
def health() -> dict:
    s = get_settings()
    return {
        "status": "ok",
        "stage": s.stage,
        "storage": s.storage_backend,
        "evidence": s.evidence_backend,
        "auth": s.auth_mode,
        "engine": "available" if engine_available() else "missing",
    }


@router.get("/v1/reference")
def reference() -> dict:
    """Vocabularies for dropdowns. Flower types must be sent exactly as listed."""
    return {
        "flower_types": list(FLOWER_TYPES),
        "conditions": list(CONDITIONS),
        "partner_types": list(PARTNER_TYPES),
        "output_types": list(RecoveryCreate.model_fields["output_type"].annotation.__args__),
        "roles": list(SELF_SERVICE_ROLES),
        "decor_levels": list(PER_GUEST_KG),
        "decor_items": list(ITEM_KG),
        "evidence_stages": ["pickup", "intake", "processing"],
    }
