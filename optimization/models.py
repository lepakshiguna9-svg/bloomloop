"""
Data models for the BloomLoop optimization engine.

All public quantities use kilograms (kg) in the API surface.
Internally the solver converts to integer grams to avoid floating-point
capacity arithmetic in NetworkX.

Unit conventions
----------------
- quantity_kg, capacity_kg, cost_per_kg : float, in kilograms
- Internally stored as grams (int) only inside graph.py / solver.py
- Costs are scaled to integer millicents (cost_per_kg * 100_000) so the
  MCF solver works with integers; results are converted back to kg / dollars.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


# ---------------------------------------------------------------------------
# Input models
# ---------------------------------------------------------------------------


class WasteBatch(BaseModel):
    """A discrete batch of floral waste available for recovery."""

    id: str = Field(..., description="Unique identifier for this batch")
    flower_types: list[str] = Field(
        ...,
        min_length=1,
        description="One or more flower types in this batch, e.g. ['rose', 'lily']",
    )
    quantity_kg: float = Field(..., gt=0, description="Total mass of the batch in kg")
    condition: Literal["fresh", "wilting", "dried", "damaged"] = Field(
        ..., description="Overall condition of the batch"
    )
    available_from: datetime = Field(
        ..., description="Earliest time the batch can be collected"
    )
    available_until: datetime = Field(
        ..., description="Hard deadline; batch becomes unrecoverable after this"
    )
    source_location: str = Field(
        ..., description="Origin location identifier (city name or coordinate string)"
    )

    @model_validator(mode="after")
    def available_window_is_positive(self) -> "WasteBatch":
        if self.available_until <= self.available_from:
            raise ValueError(
                f"Batch '{self.id}': available_until must be after available_from"
            )
        return self


class RecoveryFacility(BaseModel):
    """A facility that can receive and process floral waste."""

    id: str = Field(..., description="Unique identifier for this facility")
    name: str = Field(..., description="Human-readable name")
    accepted_flower_types: list[str] = Field(
        default_factory=list,
        description="Flower types accepted; empty list means all types accepted",
    )
    accepted_conditions: list[Literal["fresh", "wilting", "dried", "damaged"]] = Field(
        default_factory=lambda: ["fresh", "wilting", "dried", "damaged"],
        description="Batch conditions accepted by this facility",
    )
    capacity_kg: float = Field(
        ..., gt=0, description="Maximum intake for the planning horizon in kg"
    )
    processing_cost_per_kg: float = Field(
        ..., ge=0, description="Processing cost in cost units per kg"
    )
    location: str = Field(..., description="Facility location identifier")
    is_available: bool = Field(
        default=True, description="Whether the facility is currently operational"
    )


class TransportCost(BaseModel):
    """Pre-computed transport cost for one (batch, facility) pair.

    The calling backend is responsible for supplying these; the optimizer
    never invents or estimates transport costs.
    """

    batch_id: str
    facility_id: str
    cost_per_kg: float = Field(
        ..., ge=0, description="Transport cost in cost units per kg"
    )


# ---------------------------------------------------------------------------
# Output models
# ---------------------------------------------------------------------------


class AllocationEdge(BaseModel):
    """A single (batch → facility) assignment produced by the solver."""

    batch_id: str
    facility_id: str
    quantity_kg: float = Field(..., ge=0)
    transport_cost: float = Field(..., ge=0, description="Total transport cost for this edge")
    processing_cost: float = Field(..., ge=0, description="Total processing cost for this edge")

    @property
    def total_cost(self) -> float:
        return self.transport_cost + self.processing_cost


class UnallocatedBatch(BaseModel):
    """Waste that could not be assigned to any facility."""

    batch_id: str
    quantity_kg: float = Field(..., ge=0)
    reason: Literal[
        "no_compatible_facility",
        "capacity_exceeded",
        "past_deadline",
        "no_transport_cost",
    ] = Field(..., description="Primary reason this quantity could not be allocated")


class AllocationResult(BaseModel):
    """Full output of one solver run."""

    allocations: list[AllocationEdge] = Field(default_factory=list)
    unallocated_batches: list[UnallocatedBatch] = Field(default_factory=list)
    total_cost: float = Field(..., ge=0)
    solver_status: Literal["optimal", "partial", "empty"] = Field(
        ...,
        description=(
            "optimal: all waste allocated at minimum cost; "
            "partial: some waste could not be placed (penalty edges used); "
            "empty: no batches or facilities provided"
        ),
    )


# ---------------------------------------------------------------------------
# Simulation model
# ---------------------------------------------------------------------------


class SimulationScenario(BaseModel):
    """Describes a what-if change to the facility set for a simulation run."""

    disabled_facility_ids: list[str] = Field(
        default_factory=list,
        description="Facility IDs to mark unavailable for this scenario",
    )
    capacity_overrides: dict[str, float] = Field(
        default_factory=dict,
        description="Map of facility_id -> new capacity_kg to apply for this scenario",
    )

    @field_validator("capacity_overrides")
    @classmethod
    def capacities_must_be_positive(cls, v: dict[str, float]) -> dict[str, float]:
        for fid, cap in v.items():
            if cap <= 0:
                raise ValueError(
                    f"capacity_overrides['{fid}'] must be > 0, got {cap}"
                )
        return v


class SimulationResult(BaseModel):
    """Comparison of baseline vs scenario solver outputs."""

    baseline: AllocationResult
    scenario: AllocationResult
    cost_delta: float = Field(
        ...,
        description="scenario.total_cost - baseline.total_cost; positive = more expensive",
    )
    newly_unallocated: list[UnallocatedBatch] = Field(
        default_factory=list,
        description="Batches that were allocated in baseline but unallocated in scenario",
    )
