from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.domain import CollectionStatus, EvidenceStage, OutputType
from app.schemas.common import AwareDatetime, Input, Kg, Output, ShortText


class PlaceOut(Output):
    label: str
    lat: float
    lon: float


class EvidenceOut(Output):
    evidence_id: str
    stage: EvidenceStage
    content_type: str
    uploaded_by: str
    created_at: datetime
    confirmed: bool
    view_url: str | None = None


class HistoryEntry(Output):
    status: str
    at: datetime
    by: str
    note: str | None = None


class CollectionOut(Output):
    collection_id: str
    run_id: str
    batch_id: str
    event_id: str
    partner_id: str
    collector_id: str | None = None
    status: CollectionStatus
    quantity_kg: float
    window_start: datetime
    window_end: datetime
    pickup_time: datetime | None = None
    pickup_location: PlaceOut
    dropoff_location: PlaceOut
    distance_km: float
    estimated_transport_cost: float
    estimated_processing_cost: float
    collected_kg: float | None = None
    received_kg: float | None = None
    evidence: list[EvidenceOut]
    evidence_url: str | None = Field(None, description="View URL of the first confirmed pickup photo")
    recovery_id: str | None = None
    history: list[HistoryEntry]
    created_at: datetime
    updated_at: datetime


class AssignRequest(Input):
    collector_id: str


class ScheduleRequest(Input):
    pickup_time: AwareDatetime


class CollectRequest(Input):
    collected_kg: Kg
    evidence_ids: list[str] = Field(min_length=1, max_length=10)
    note: ShortText | None = None


class DeliverRequest(Input):
    received_kg: Kg
    evidence_ids: list[str] = Field(min_length=1, max_length=10)
    note: ShortText | None = None


class CancelRequest(Input):
    reason: ShortText


class UploadUrlRequest(Input):
    stage: EvidenceStage
    content_type: Literal["image/jpeg", "image/png", "image/webp", "application/pdf"]


class UploadUrlOut(Output):
    evidence_id: str
    method: Literal["POST"] = "POST"
    url: str
    fields: dict[str, str]
    expires_in: int
    max_bytes: int


class RecoveryCreate(Input):
    processed_kg: Kg
    output_type: OutputType
    output_quantity_kg: float | None = Field(None, ge=0, le=100_000)
    evidence_ids: list[str] = Field(default_factory=list, max_length=10)
    notes: ShortText | None = None


class VerifyRequest(Input):
    verified: bool = True
    note: ShortText | None = None


class RecoveryOut(Output):
    recovery_id: str
    collection_id: str
    batch_id: str
    event_id: str
    partner_id: str
    processed_kg: float
    output_type: OutputType
    output_quantity_kg: float | None = None
    evidence_ids: list[str]
    notes: str | None = None
    verified: bool
    verified_by: str | None = None
    verified_at: datetime | None = None
    verification_note: str | None = None
    created_by: str
    created_at: datetime
    updated_at: datetime
