from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Query, Response

from app.auth import CurrentUser, get_current_user, require_role
from app.schemas.allocation import AllocationRunRequest, RunOut, SimulateOut, SimulateRequest
from app.schemas.common import ERROR_RESPONSES
from app.services import allocation as svc
from app.services import analytics

router = APIRouter(prefix="/v1", responses=ERROR_RESPONSES)
admin = require_role("admin")


@router.post("/allocation-runs", response_model=RunOut, tags=["optimize"])
def create_run(body: AllocationRunRequest, response: Response, user: CurrentUser = Depends(admin)) -> dict:
    """BloomOptimize. `preview` changes nothing; `commit` creates collections and
    reserves partner capacity."""
    result = svc.run(user.user_id, body.mode, body.batch_ids, body.auto_assign_collectors)
    response.status_code = 201 if body.mode == "commit" else 200
    return result


@router.get("/allocation-runs", response_model=list[RunOut], tags=["optimize"])
def list_runs(_: CurrentUser = Depends(admin)) -> list[dict]:
    return svc.list_runs()


@router.get("/allocation-runs/{run_id}", response_model=RunOut, tags=["optimize"])
def get_run(run_id: str, _: CurrentUser = Depends(admin)) -> dict:
    return svc.get_run(run_id)


@router.post("/simulations", response_model=SimulateOut, tags=["simulate"])
def simulate(body: SimulateRequest, _: CurrentUser = Depends(admin)) -> dict:
    """BloomSimulator: what-if (partners disabled / capacity changed). Nothing is saved."""
    return svc.simulate(body.disabled_partner_ids, body.capacity_overrides, body.batch_ids)


@router.get("/analytics/summary", tags=["impact"])
def impact_summary(
    date_from: date | None = Query(None, alias="from"),
    date_to: date | None = Query(None, alias="to"),
    user: CurrentUser = Depends(get_current_user),
) -> dict:
    """BloomImpact, scoped to the caller (admins: global)."""
    return analytics.summary(user, date_from, date_to)


@router.get("/analytics/events/{event_id}", tags=["impact"])
def event_impact(event_id: str, user: CurrentUser = Depends(require_role("organizer", "decorator"))) -> dict:
    return analytics.event_impact(user, event_id)
