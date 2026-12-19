from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.auth import CurrentUser, get_current_user, require_role
from app.domain import CollectionStatus
from app.schemas.collections import (
    AssignRequest,
    CancelRequest,
    CollectionOut,
    CollectRequest,
    DeliverRequest,
    RecoveryCreate,
    RecoveryOut,
    ScheduleRequest,
    UploadUrlOut,
    UploadUrlRequest,
    VerifyRequest,
)
from app.schemas.common import ERROR_RESPONSES
from app.services import collections as svc
from app.services import recovery as recovery_svc

router = APIRouter(prefix="/v1", responses=ERROR_RESPONSES)
TAG = ["collections"]


@router.get("/collections", response_model=list[CollectionOut], tags=TAG)
def list_collections(
    status: CollectionStatus | None = Query(None), user: CurrentUser = Depends(get_current_user)
) -> list[dict]:
    """Role-filtered: organizers see their events, recyclers their partners, collectors
    their assigned + claimable pickups, admins everything."""
    return [svc.view(c) for c in svc.list_for(user, status)]


@router.get("/collections/{collection_id}", response_model=CollectionOut, tags=TAG)
def get_collection(collection_id: str, user: CurrentUser = Depends(get_current_user)) -> dict:
    return svc.view(svc.get_visible(user, collection_id))


@router.post("/collections/{collection_id}/claim", response_model=CollectionOut, tags=TAG)
def claim(collection_id: str, user: CurrentUser = Depends(require_role("collector"))) -> dict:
    return svc.claim(user, collection_id)


@router.post("/collections/{collection_id}/assign", response_model=CollectionOut, tags=TAG)
def assign(collection_id: str, body: AssignRequest, user: CurrentUser = Depends(require_role("admin"))) -> dict:
    return svc.assign(user, collection_id, body)


@router.patch("/collections/{collection_id}/schedule", response_model=CollectionOut, tags=TAG)
def schedule(collection_id: str, body: ScheduleRequest, user: CurrentUser = Depends(get_current_user)) -> dict:
    """Set the pickup time (must be inside the collection window)."""
    return svc.schedule(user, collection_id, body)


@router.post("/collections/{collection_id}/evidence", response_model=UploadUrlOut, tags=["evidence"])
def request_upload(
    collection_id: str, body: UploadUrlRequest, user: CurrentUser = Depends(get_current_user)
) -> dict:
    """Returns a presigned POST. Send multipart/form-data with every `fields` entry
    followed by `file` to `url`, then reference `evidence_id` in the status call."""
    return svc.create_upload(user, collection_id, body)


@router.post("/collections/{collection_id}/collect", response_model=CollectionOut, tags=TAG)
def collect(collection_id: str, body: CollectRequest, user: CurrentUser = Depends(get_current_user)) -> dict:
    """Collector confirms pickup with weight and pickup photo(s)."""
    return svc.collect(user, collection_id, body)


@router.post("/collections/{collection_id}/deliver", response_model=CollectionOut, tags=TAG)
def deliver(collection_id: str, body: DeliverRequest, user: CurrentUser = Depends(get_current_user)) -> dict:
    """Recycler confirms intake with received weight and intake photo(s)."""
    return svc.deliver(user, collection_id, body)


@router.post("/collections/{collection_id}/cancel", response_model=CollectionOut, tags=TAG)
def cancel(collection_id: str, body: CancelRequest, user: CurrentUser = Depends(require_role("admin"))) -> dict:
    return svc.cancel(user, collection_id, body)


@router.post(
    "/collections/{collection_id}/recovery", response_model=RecoveryOut, status_code=201, tags=["recovery"]
)
def record_recovery(
    collection_id: str, body: RecoveryCreate, user: CurrentUser = Depends(get_current_user)
) -> dict:
    """Recycler records processing outcome; collection becomes `processed`."""
    return recovery_svc.create(user, collection_id, body)


@router.get("/recovery-records", response_model=list[RecoveryOut], tags=["recovery"])
def list_recovery(user: CurrentUser = Depends(get_current_user)) -> list[dict]:
    return recovery_svc.list_for(user)


@router.get("/recovery-records/{recovery_id}", response_model=RecoveryOut, tags=["recovery"])
def get_recovery(recovery_id: str, user: CurrentUser = Depends(get_current_user)) -> dict:
    return recovery_svc.get(user, recovery_id)


@router.post("/recovery-records/{recovery_id}/verify", response_model=RecoveryOut, tags=["recovery"])
def verify_recovery(
    recovery_id: str, body: VerifyRequest, user: CurrentUser = Depends(require_role("admin"))
) -> dict:
    return recovery_svc.verify(user, recovery_id, body)
