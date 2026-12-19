"""Shared vocabularies. `Condition` must match optimization.models.WasteBatch.condition."""
from __future__ import annotations

from typing import Literal

Role = Literal["organizer", "decorator", "recycler", "collector", "admin"]
SELF_SERVICE_ROLES: tuple[str, ...] = ("organizer", "decorator", "recycler", "collector")
EVENT_ROLES: tuple[str, ...] = ("organizer", "decorator")  # venues and decorators/planners

Condition = Literal["fresh", "wilting", "dried", "damaged"]
CONDITIONS: tuple[str, ...] = ("fresh", "wilting", "dried", "damaged")

PartnerType = Literal["reuse", "upcycle", "compost", "biogas"]
PARTNER_TYPES: tuple[str, ...] = ("reuse", "upcycle", "compost", "biogas")

OutputType = Literal[
    "reused_decor", "compost", "vermicompost", "biogas", "natural_dye", "incense",
    "potpourri", "handmade_paper", "essential_oil", "other",
]

DecorLevel = Literal["light", "medium", "heavy"]

# Flower-type matching in the optimizer is exact string equality, so the API only
# accepts these normalised values.
FLOWER_TYPES: tuple[str, ...] = (
    "rose", "marigold", "jasmine", "tuberose", "chrysanthemum", "lily", "carnation",
    "orchid", "gerbera", "lotus", "gladiolus", "hydrangea", "lavender", "gypsophila",
    "foliage", "other",
)

BatchStatus = Literal[
    "declared", "partially_allocated", "allocated", "collected", "processed", "expired", "cancelled"
]
OPEN_BATCH_STATUSES: tuple[str, ...] = ("declared", "partially_allocated")

CollectionStatus = Literal[
    "pending_assignment", "scheduled", "collected", "delivered", "processed", "cancelled"
]
COLLECTION_STATUSES: tuple[str, ...] = (
    "pending_assignment", "scheduled", "collected", "delivered", "processed", "cancelled"
)
ACTIVE_COLLECTION_STATUSES: tuple[str, ...] = ("pending_assignment", "scheduled", "collected")

EvidenceStage = Literal["pickup", "intake", "processing"]

EVIDENCE_CONTENT_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf",
}


def normalise_flower_types(values: list[str]) -> list[str]:
    out: list[str] = []
    for v in values:
        ft = v.strip().lower().replace(" ", "_")
        if ft not in FLOWER_TYPES:
            raise ValueError(f"unknown flower type '{v}'; see GET /v1/reference")
        if ft not in out:
            out.append(ft)
    return out
