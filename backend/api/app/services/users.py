from __future__ import annotations

from app.auth import CurrentUser, Principal
from app.core.errors import Conflict
from app.db import get_db
from app.schemas.users import OnboardRequest, UserUpdate
from app.services.common import load, new_item, save


def onboard(principal: Principal, body: OnboardRequest) -> dict:
    if get_db().get("users", principal.user_id):
        raise Conflict("Profile already exists; use PATCH /v1/me", code="profile_exists")
    item = new_item(user_id=principal.user_id, email=principal.email, **body.model_dump(exclude_none=True))
    return save("users", item)


def update_me(user: CurrentUser, body: UserUpdate) -> dict:
    item = load("users", user.user_id, "User")
    item.update(body.model_dump(exclude_unset=True))
    return save("users", item)


def set_role(user_id: str, role: str) -> dict:
    item = load("users", user_id, "User")
    item["role"] = role
    return save("users", item)


def list_users() -> list[dict]:
    return sorted(get_db().scan("users"), key=lambda u: u["created_at"])


def dev_upsert(user_id: str, role: str, display_name: str | None, email: str | None) -> dict:
    """Local-only: create or update a user so testers can switch roles quickly."""
    item = get_db().get("users", user_id) or new_item(user_id=user_id)
    item["role"] = role
    item["display_name"] = display_name or item.get("display_name") or user_id
    item["email"] = email or item.get("email") or f"{user_id}@example.test"
    return save("users", item)
