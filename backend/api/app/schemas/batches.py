from __future__ import annotations

from datetime import datetime

from pydantic import Field, field_validator, model_validator

from app.domain import BatchStatus, Condition, PartnerType, normalise_flower_types
from app.schemas.common import AwareDatetime, Input, Kg, LocationOut, Output, ShortText


class _FlowerTypesMixin:
    @field_validator("flower_types", check_fields=False)
    @classmethod
    def _norm(cls, v: list[str] | None) -> list[str] | None:
        return normalise_flower_types(v) if v is not None else v


class BatchCreate(_FlowerTypesMixin, Input):
    flower_types: list[str] = Field(min_length=1, max_length=10, examples=[["rose", "marigold"]])
    condition: Condition
    quantity_kg: Kg
    available_from: AwareDatetime
    available_until: AwareDatetime
    notes: ShortText | None = None

    @model_validator(mode="after")
    def _window(self) -> "BatchCreate":
        if self.available_until <= self.available_from:
            raise ValueError("available_until must be after available_from")
        return self


class BatchUpdate(_FlowerTypesMixin, Input):
    flower_types: list[str] | None = Field(None, min_length=1, max_length=10)
    condition: Condition | None = None
    quantity_kg: Kg | None = None
    available_from: AwareDatetime | None = None
    available_until: AwareDatetime | None = None
    notes: ShortText | None = None


class BatchOut(Output):
    batch_id: str
    event_id: str
    owner_id: str
    venue: str
    location: LocationOut
    flower_types: list[str]
    condition: Condition
    quantity_kg: float
    remaining_kg: float
    available_from: datetime
    available_until: datetime
    notes: str | None = None
    status: BatchStatus
    last_unallocated_reason: str | None = None
    created_at: datetime
    updated_at: datetime


class PartnerMatch(Output):
    partner_id: str
    name: str
    partner_type: PartnerType
    distance_km: float
    within_service_area: bool
    compatible: bool
    available_capacity_kg: float
    can_take_all: bool
    estimated_cost_per_kg: float | None
    issues: list[str]
