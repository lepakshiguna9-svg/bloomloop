from __future__ import annotations

import datetime as dt
from datetime import datetime

from pydantic import Field

from app.domain import DecorLevel
from app.schemas.common import AwareDatetime, Input, Location, LocationOut, Name, Output, ShortText


class DecorItems(Input):
    garlands: int = Field(0, ge=0, le=10_000)
    centerpieces: int = Field(0, ge=0, le=10_000)
    stage_backdrops: int = Field(0, ge=0, le=100)
    mandaps: int = Field(0, ge=0, le=20)
    car_decorations: int = Field(0, ge=0, le=100)
    bouquets: int = Field(0, ge=0, le=10_000)


class Decor(Input):
    level: DecorLevel = "medium"
    items: DecorItems = Field(default_factory=DecorItems)


class ForecastRequest(Input):
    guest_count: int = Field(ge=1, le=50_000)
    decor: Decor = Field(default_factory=Decor)


class ForecastOut(Output):
    estimated_waste_kg: float
    range_kg: tuple[float, float]
    method: str
    breakdown: dict[str, float]


class EventCreate(Input):
    name: Name
    venue: Name
    address: ShortText | None = None
    location: Location
    date: dt.date
    end_time: AwareDatetime | None = None
    guest_count: int = Field(ge=1, le=50_000)
    decor: Decor = Field(default_factory=Decor)


class EventUpdate(Input):
    name: Name | None = None
    venue: Name | None = None
    address: ShortText | None = None
    location: Location | None = None
    date: dt.date | None = None
    end_time: AwareDatetime | None = None
    guest_count: int | None = Field(None, ge=1, le=50_000)
    decor: Decor | None = None


class EventOut(Output):
    event_id: str
    owner_id: str
    name: str
    venue: str
    address: str | None = None
    location: LocationOut
    date: dt.date
    end_time: datetime | None = None
    guest_count: int
    decor: dict
    estimated_waste_kg: float
    forecast: ForecastOut
    actual_waste_kg: float
    status: str
    created_at: datetime
    updated_at: datetime
