from __future__ import annotations

from datetime import datetime

from pydantic import Field, field_validator, model_validator

from app.domain import CONDITIONS, Condition, PartnerType, normalise_flower_types
from app.schemas.common import Input, Location, LocationOut, Name, Output, Phone, ShortText


class ServiceArea(Input):
    label: Name | None = None
    location: Location
    radius_km: float = Field(gt=0, le=300)


class ServiceAreaOut(Output):
    label: str | None = None
    location: LocationOut
    radius_km: float


class _AcceptedFlowersMixin:
    @field_validator("accepted_flowers", check_fields=False)
    @classmethod
    def _norm(cls, v: list[str] | None) -> list[str] | None:
        return normalise_flower_types(v) if v is not None else v


class PartnerCreate(_AcceptedFlowersMixin, Input):
    name: Name
    partner_type: PartnerType
    address: ShortText | None = None
    contact_phone: Phone | None = None
    service_area: ServiceArea
    accepted_flowers: list[str] = Field(default_factory=list, description="Empty = accepts all flower types")
    accepted_conditions: list[Condition] = Field(default_factory=lambda: list(CONDITIONS), min_length=1)
    capacity_kg: float = Field(gt=0, le=100_000, description="Daily intake capacity")
    available_capacity_kg: float | None = Field(
        None, ge=0, le=100_000, description="Capacity left for the next allocation; defaults to capacity_kg"
    )
    processing_cost_per_kg: float = Field(0.0, ge=0, le=10_000)
    is_available: bool = True

    @model_validator(mode="after")
    def _cap(self) -> "PartnerCreate":
        if self.available_capacity_kg is None:
            self.available_capacity_kg = self.capacity_kg
        if self.available_capacity_kg > self.capacity_kg:
            raise ValueError("available_capacity_kg cannot exceed capacity_kg")
        return self


class PartnerUpdate(_AcceptedFlowersMixin, Input):
    name: Name | None = None
    partner_type: PartnerType | None = None
    address: ShortText | None = None
    contact_phone: Phone | None = None
    service_area: ServiceArea | None = None
    accepted_flowers: list[str] | None = None
    accepted_conditions: list[Condition] | None = Field(None, min_length=1)
    capacity_kg: float | None = Field(None, gt=0, le=100_000)
    available_capacity_kg: float | None = Field(None, ge=0, le=100_000)
    processing_cost_per_kg: float | None = Field(None, ge=0, le=10_000)
    is_available: bool | None = None


class VerificationUpdate(Input):
    """Admin decision on a partner or collector registration."""

    verified: bool = True
    note: ShortText | None = None


class PartnerOut(Output):
    partner_id: str
    owner_id: str | None = Field(None, description="Only shown to the owner and admins")
    name: str
    partner_type: PartnerType
    address: str | None = None
    contact_phone: str | None = None
    service_area: ServiceAreaOut
    accepted_flowers: list[str]
    accepted_conditions: list[Condition]
    capacity_kg: float
    available_capacity_kg: float
    processing_cost_per_kg: float
    is_available: bool
    is_verified: bool = Field(False, description="Set by an admin; only verified partners receive allocations")
    verified_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class CollectorCreate(Input):
    name: Name
    phone: Phone | None = None
    base_location: Location
    service_radius_km: float = Field(gt=0, le=300)
    vehicle_capacity_kg: float = Field(gt=0, le=50_000)
    is_available: bool = True


class CollectorUpdate(Input):
    name: Name | None = None
    phone: Phone | None = None
    base_location: Location | None = None
    service_radius_km: float | None = Field(None, gt=0, le=300)
    vehicle_capacity_kg: float | None = Field(None, gt=0, le=50_000)
    is_available: bool | None = None


class CollectorOut(Output):
    collector_id: str
    owner_id: str
    name: str
    phone: str | None = None
    base_location: LocationOut
    service_radius_km: float
    vehicle_capacity_kg: float
    is_available: bool
    is_verified: bool = Field(False, description="Set by an admin; only verified collectors are assigned or can claim")
    verified_at: datetime | None = None
    active_collections: int
    created_at: datetime
    updated_at: datetime
