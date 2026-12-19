"""Small shared helpers: ids, time, kg rounding, geo distance."""
from __future__ import annotations

import math
import secrets
import time
from datetime import datetime, timezone

# Quantities are compared with a half-gram tolerance (optimizer works in whole grams).
EPS_KG = 0.0005


def new_id(prefix: str) -> str:
    """Time-sortable id, e.g. evt_0193f1c2a4b1e3f9a0c2d4."""
    return f"{prefix}_{int(time.time() * 1000):012x}{secrets.token_hex(5)}"


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(microsecond=0)


def to_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        raise ValueError("datetime must include a timezone offset")
    return dt.astimezone(timezone.utc)


def round_kg(value: float) -> float:
    return round(value, 3)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))
