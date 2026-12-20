"""Authentication (who are you) and role checks (what may you do).

- AUTH_MODE=cognito: API Gateway's JWT authorizer has already validated the Cognito
  token; we read the verified claims from the Lambda event that Mangum attaches.
- AUTH_MODE=dev: we verify a locally issued HS256 token (POST /v1/dev/token).

Roles live in the `users` table, never in the token, so role changes take effect
immediately and local/AWS behave the same.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

import jwt
from fastapi import Depends, Request

from app.auth.tokens import verify_dev_token
from app.config import get_settings
from app.core.errors import Forbidden, Unauthorized
from app.db import get_db


@dataclass(frozen=True)
class Principal:
    user_id: str
    email: str | None


@dataclass(frozen=True)
class CurrentUser:
    user_id: str
    email: str | None
    role: str
    profile: dict

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def _cognito_claims(request: Request) -> dict | None:
    event = request.scope.get("aws.event") or {}
    return (((event.get("requestContext") or {}).get("authorizer") or {}).get("jwt") or {}).get("claims")


def get_principal(request: Request) -> Principal:
    settings = get_settings()
    if settings.auth_mode == "cognito":
        claims = _cognito_claims(request)
        if not claims or "sub" not in claims:
            raise Unauthorized("Missing or invalid credentials")
        return Principal(user_id=claims["sub"], email=claims.get("email"))

    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise Unauthorized("Missing bearer token")
    try:
        claims = verify_dev_token(token)
    except jwt.PyJWTError as exc:
        raise Unauthorized(f"Invalid token: {exc}") from exc
    return Principal(user_id=claims["sub"], email=claims.get("email"))


def get_current_user(principal: Principal = Depends(get_principal)) -> CurrentUser:
    profile = get_db().get("users", principal.user_id)
    if not profile:
        raise Forbidden("Complete onboarding first (POST /v1/me)", code="profile_not_found")
    return CurrentUser(principal.user_id, profile.get("email"), profile["role"], profile)


def require_role(*roles: str) -> Callable[..., CurrentUser]:
    allowed = set(roles) | {"admin"}

    def dependency(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed:
            raise Forbidden(f"Requires role: {', '.join(sorted(allowed))}")
        return user

    return dependency
