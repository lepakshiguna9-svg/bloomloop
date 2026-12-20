from __future__ import annotations

from fastapi import APIRouter, Depends, Query

from app.auth import CurrentUser, require_role
from app.domain import EVENT_ROLES, BatchStatus
from app.schemas.batches import BatchCreate, BatchOut, BatchUpdate, PartnerMatch
from app.schemas.common import ERROR_RESPONSES
from app.schemas.events import EventCreate, EventOut, EventUpdate, ForecastOut, ForecastRequest
from app.services import batches as batch_svc
from app.services import events as event_svc
from app.services import forecast, matching
from app.db import get_db
from app.services.common import load

router = APIRouter(prefix="/v1", tags=["events & batches"], responses=ERROR_RESPONSES)
event_user = require_role(*EVENT_ROLES)


@router.post("/forecast", response_model=ForecastOut, tags=["forecast"])
def forecast_waste(body: ForecastRequest, _: CurrentUser = Depends(event_user)) -> dict:
    """BloomForecast: stateless estimate (no event is created)."""
    return forecast.estimate(body.guest_count, body.decor.model_dump())


@router.post("/events", response_model=EventOut, status_code=201)
def create_event(body: EventCreate, user: CurrentUser = Depends(event_user)) -> dict:
    return event_svc.create(user, body)


@router.get("/events", response_model=list[EventOut])
def list_events(user: CurrentUser = Depends(event_user)) -> list[dict]:
    return event_svc.list_for(user)


@router.get("/events/{event_id}", response_model=EventOut)
def get_event(event_id: str, user: CurrentUser = Depends(event_user)) -> dict:
    return event_svc.get(user, event_id)


@router.patch("/events/{event_id}", response_model=EventOut)
def update_event(event_id: str, body: EventUpdate, user: CurrentUser = Depends(event_user)) -> dict:
    return event_svc.update(user, event_id, body)


@router.post("/events/{event_id}/batches", response_model=BatchOut, status_code=201)
def declare_batch(event_id: str, body: BatchCreate, user: CurrentUser = Depends(event_user)) -> dict:
    return batch_svc.create(user, event_id, body)


@router.get("/events/{event_id}/batches", response_model=list[BatchOut])
def list_event_batches(event_id: str, user: CurrentUser = Depends(event_user)) -> list[dict]:
    return batch_svc.list_for_event(user, event_id)


@router.get("/batches", response_model=list[BatchOut])
def list_batches(
    status: BatchStatus | None = Query(None), _: CurrentUser = Depends(require_role("admin"))
) -> list[dict]:
    """Coordinator view across all events."""
    return batch_svc.list_all(status)


@router.get("/batches/{batch_id}", response_model=BatchOut)
def get_batch(batch_id: str, user: CurrentUser = Depends(event_user)) -> dict:
    return batch_svc.with_event(batch_svc.get_owned(user, batch_id))


@router.patch("/batches/{batch_id}", response_model=BatchOut)
def update_batch(batch_id: str, body: BatchUpdate, user: CurrentUser = Depends(event_user)) -> dict:
    return batch_svc.update(user, batch_id, body)


@router.post("/batches/{batch_id}/cancel", response_model=BatchOut)
def cancel_batch(batch_id: str, user: CurrentUser = Depends(event_user)) -> dict:
    return batch_svc.cancel(user, batch_id)


@router.get("/batches/{batch_id}/matches", response_model=list[PartnerMatch], tags=["capacity match"])
def batch_matches(batch_id: str, user: CurrentUser = Depends(event_user)) -> list[dict]:
    """CapacityMatch: compatible partners with distance, capacity and cost per kg."""
    batch = batch_svc.get_owned(user, batch_id)
    event = load("events", batch["event_id"], "Event")
    return matching.matches_for(batch, event["location"], get_db().scan("partners"))
