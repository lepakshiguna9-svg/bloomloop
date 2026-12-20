from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.domain import Role
from app.schemas.common import Input, Name, Output, Phone

SelfServiceRole = Literal["organizer", "decorator", "recycler", "collector"]


class OnboardRequest(Input):
    role: SelfServiceRole
    display_name: Name
    org_name: Name | None = None
    phone: Phone | None = None


class UserUpdate(Input):
    display_name: Name | None = None
    org_name: Name | None = None
    phone: Phone | None = None


class UserOut(Output):
    user_id: str
    email: str | None = None
    role: Role
    display_name: str
    org_name: str | None = None
    phone: str | None = None
    created_at: datetime
    updated_at: datetime


class RoleUpdate(Input):
    role: Role


class DevTokenRequest(Input):
    user_id: str = Field(pattern=r"^[a-zA-Z0-9_\-]{3,64}$", examples=["usr_priya"])
    role: Role = "organizer"
    display_name: Name | None = None
    email: str | None = Field(None, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=254)


class DevTokenOut(Output):
    access_token: str
    token_type: Literal["Bearer"] = "Bearer"
    expires_in: int
    user: UserOut
