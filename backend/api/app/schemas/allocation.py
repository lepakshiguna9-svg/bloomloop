from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.common import Input, Output


class AllocationRunRequest(Input):
    mode: Literal["preview", "commit"] = "preview"
    batch_ids: list[str] | None = Field(None, max_length=200, description="Limit the run to these batches")
    auto_assign_collectors: bool = True


class AllocationOut(Output):
    batch_id: str
    partner_id: str
    quantity_kg: float
    distance_km: float
    transport_cost: float
    processing_cost: float


class UnallocatedOut(Output):
    batch_id: str
    quantity_kg: float
    reason: str
    reason_text: str


class ConflictOut(Output):
    batch_id: str
    partner_id: str
    quantity_kg: float
    reason: str


class RunOut(Output):
    run_id: str
    mode: Literal["preview", "commit"]
    triggered_by: str
    solver_status: str
    input_summary: dict
    allocations: list[AllocationOut]
    unallocated: list[UnallocatedOut]
    report: dict
    collection_ids: list[str]
    conflicts: list[ConflictOut]
    created_at: datetime


class SimulateRequest(Input):
    disabled_partner_ids: list[str] = Field(default_factory=list, max_length=200)
    capacity_overrides: dict[str, float] = Field(default_factory=dict, description="partner_id -> capacity kg")
    batch_ids: list[str] | None = Field(None, max_length=200)

    @field_validator("capacity_overrides")
    @classmethod
    def _positive(cls, v: dict[str, float]) -> dict[str, float]:
        if any(c <= 0 or c > 100_000 for c in v.values()):
            raise ValueError("capacity overrides must be in (0, 100000]")
        return v


class PlanSummary(Output):
    solver_status: str
    total_cost: float
    allocated_kg: float
    unallocated_kg: float
    allocations: list[AllocationOut]


class SimulateOut(Output):
    baseline: PlanSummary
    scenario: PlanSummary
    cost_delta: float
    newly_unallocated: list[UnallocatedOut]
