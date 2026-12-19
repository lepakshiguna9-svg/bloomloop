from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.auth import CurrentUser, get_current_user, require_role
from app.core.errors import NotFound
from app.schemas.common import ERROR_RESPONSES
from app.schemas.partners import (
    CollectorCreate,
    CollectorOut,
    CollectorUpdate,
    PartnerCreate,
    PartnerOut,
    PartnerUpdate,
    VerificationUpdate,
)
from app.services import partners as svc

router = APIRouter(prefix="/v1", responses=ERROR_RESPONSES)


@router.post("/partners", response_model=PartnerOut, status_code=201, tags=["partners"])
def create_partner(body: PartnerCreate, user: CurrentUser = Depends(require_role("recycler"))) -> dict:
    """Register a recovery partner (recycler / processing facility)."""
    return svc.create_partner(user, body)


@router.get("/partners", response_model=list[PartnerOut], tags=["partners"])
def list_partners(mine: bool = Query(False), user: CurrentUser = Depends(get_current_user)) -> list[dict]:
    return svc.list_partners(user, mine)


@router.get("/partners/{partner_id}", response_model=PartnerOut, tags=["partners"])
def get_partner(partner_id: str, user: CurrentUser = Depends(get_current_user)) -> dict:
    return svc.get_partner(user, partner_id)


@router.patch("/partners/{partner_id}", response_model=PartnerOut, tags=["partners"])
def update_partner(
    partner_id: str, body: PartnerUpdate, user: CurrentUser = Depends(require_role("recycler"))
) -> dict:
    """Update capacity, availability, accepted flowers/conditions or cost.
    Changing name, type, address or service area requires admin re-verification."""
    return svc.update_partner(user, partner_id, body)


@router.post("/partners/{partner_id}/verify", response_model=PartnerOut, tags=["partners"])
def verify_partner(
    partner_id: str, body: VerificationUpdate, user: CurrentUser = Depends(require_role("admin"))
) -> dict:
    """Admin approves (or revokes) a partner. Only verified partners receive allocations."""
    return svc.verify_partner(user, partner_id, body)


@router.post("/collectors", response_model=CollectorOut, status_code=201, tags=["collectors"])
def create_collector(body: CollectorCreate, user: CurrentUser = Depends(require_role("collector"))) -> dict:
    return svc.create_collector(user, body)


@router.get("/collectors", response_model=list[CollectorOut], tags=["collectors"])
def list_collectors(_: CurrentUser = Depends(require_role("admin"))) -> list[dict]:
    return svc.list_collectors()


@router.get("/collectors/me", response_model=CollectorOut, tags=["collectors"])
def my_collector(user: CurrentUser = Depends(require_role("collector"))) -> dict:
    c = svc.my_collector(user)
    if not c:
        raise NotFound("No collector profile yet (POST /v1/collectors)", code="collector_profile_missing")
    return c


@router.get("/collectors/{collector_id}", response_model=CollectorOut, tags=["collectors"])
def get_collector(collector_id: str, user: CurrentUser = Depends(require_role("collector"))) -> dict:
    return svc.get_collector(user, collector_id)


@router.patch("/collectors/{collector_id}", response_model=CollectorOut, tags=["collectors"])
def update_collector(
    collector_id: str, body: CollectorUpdate, user: CurrentUser = Depends(require_role("collector"))
) -> dict:
    return svc.update_collector(user, collector_id, body)


@router.post("/collectors/{collector_id}/verify", response_model=CollectorOut, tags=["collectors"])
def verify_collector(
    collector_id: str, body: VerificationUpdate, user: CurrentUser = Depends(require_role("admin"))
) -> dict:
    """Admin approves (or revokes) a collector. Only verified collectors are assigned or can claim."""
    return svc.verify_collector(user, collector_id, body)
