from __future__ import annotations

from fastapi import APIRouter, Depends

from app.auth import CurrentUser, Principal, get_current_user, get_principal, require_role
from app.core.errors import NotFound
from app.db import get_db
from app.schemas.common import ERROR_RESPONSES
from app.schemas.users import OnboardRequest, RoleUpdate, UserOut, UserUpdate
from app.services import users as user_svc

router = APIRouter(prefix="/v1", tags=["users"], responses=ERROR_RESPONSES)


@router.get("/me", response_model=UserOut)
def get_me(principal: Principal = Depends(get_principal)) -> dict:
    """404 `profile_not_found` means the signed-in user still needs onboarding."""
    profile = get_db().get("users", principal.user_id)
    if not profile:
        raise NotFound("Complete onboarding with POST /v1/me", code="profile_not_found")
    return profile


@router.post("/me", response_model=UserOut, status_code=201)
def onboard(body: OnboardRequest, principal: Principal = Depends(get_principal)) -> dict:
    return user_svc.onboard(principal, body)


@router.patch("/me", response_model=UserOut)
def update_me(body: UserUpdate, user: CurrentUser = Depends(get_current_user)) -> dict:
    return user_svc.update_me(user, body)


@router.get("/users", response_model=list[UserOut])
def list_users(_: CurrentUser = Depends(require_role("admin"))) -> list[dict]:
    return user_svc.list_users()


@router.put("/users/{user_id}/role", response_model=UserOut)
def set_role(user_id: str, body: RoleUpdate, _: CurrentUser = Depends(require_role("admin"))) -> dict:
    return user_svc.set_role(user_id, body.role)
