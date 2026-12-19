"""Local-only HS256 tokens and HMAC signatures. Never used when AUTH_MODE=cognito."""
from __future__ import annotations

import hashlib
import hmac
from datetime import timedelta

import jwt

from app.config import get_settings
from app.core.util import utcnow

ISSUER = "bloomloop-dev"


def issue_dev_token(user_id: str, email: str) -> tuple[str, int]:
    s = get_settings()
    ttl = s.dev_token_ttl_minutes * 60
    now = utcnow()
    claims = {
        "iss": ISSUER,
        "sub": user_id,
        "email": email,
        "iat": now,
        "exp": now + timedelta(seconds=ttl),
    }
    return jwt.encode(claims, s.signing_key(), algorithm="HS256"), ttl


def verify_dev_token(token: str) -> dict:
    s = get_settings()
    return jwt.decode(
        token, s.signing_key(), algorithms=["HS256"], issuer=ISSUER, options={"require": ["exp", "sub"]}
    )


def hmac_sign(message: str) -> str:
    return hmac.new(get_settings().signing_key(), message.encode(), hashlib.sha256).hexdigest()


def hmac_verify(message: str, signature: str) -> bool:
    return hmac.compare_digest(hmac_sign(message), signature)
