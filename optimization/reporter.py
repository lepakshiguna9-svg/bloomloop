"""
reporter.py — Summary statistics and unallocated waste explanations.

Accepts an AllocationResult and the original batch list to produce
a human-readable report suitable for dashboard display or logging.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from optimization.models import AllocationResult, WasteBatch


@dataclass
class AllocationReport:
    """Aggregated statistics for one solver run."""

    total_generated_kg: float
    total_allocated_kg: float
    total_unallocated_kg: float
    recovery_percentage: float          # 0.0 – 100.0
    total_transport_cost: float
    total_processing_cost: float
    total_cost: float
    solver_status: str
    unallocated_summary: list[dict]     # one entry per unallocated batch
    facility_utilization: dict[str, float]  # facility_id → kg received


REASON_LABELS: dict[str, str] = {
    "no_compatible_facility": (
        "No compatible facility — no facility accepts this flower type "
        "and condition combination"
    ),
    "capacity_exceeded": (
        "Facility capacity exhausted — all compatible facilities were full "
        "before this quantity could be placed"
    ),
    "past_deadline": (
        "Past availability deadline — the batch expired before the "
        "planning horizon started"
    ),
    "no_transport_cost": (
        "No transport cost provided — the calling backend did not supply "
        "a transport cost for any (batch, facility) pair involving this batch"
    ),
}


def build_report(
    result: AllocationResult,
    batches: list[WasteBatch],
) -> AllocationReport:
    """Build a summary report from an AllocationResult.

    Parameters
    ----------
    result:
        Output of solver.solve().
    batches:
        The original batch list passed to the solver (used to compute
        total generated quantity and cross-reference unallocated reasons).

    Returns
    -------
    AllocationReport with all statistics populated.
    """
    batch_index = {b.id: b for b in batches}

    total_generated = sum(b.quantity_kg for b in batches)
    total_allocated = sum(a.quantity_kg for a in result.allocations)
    total_unallocated = sum(u.quantity_kg for u in result.unallocated_batches)

    # Recovery percentage: guard against zero division
    recovery_pct = (
        (total_allocated / total_generated * 100.0) if total_generated > 0 else 0.0
    )

    total_transport = sum(a.transport_cost for a in result.allocations)
    total_processing = sum(a.processing_cost for a in result.allocations)

    # Unallocated summary: one entry per batch with reason explanation
    unallocated_summary = []
    for u in result.unallocated_batches:
        batch = batch_index.get(u.batch_id)
        entry = {
            "batch_id": u.batch_id,
            "quantity_kg": u.quantity_kg,
            "reason_code": u.reason,
            "reason_text": REASON_LABELS.get(u.reason, u.reason),
        }
        if batch:
            entry["flower_types"] = batch.flower_types
            entry["condition"] = batch.condition
            entry["source_location"] = batch.source_location
        unallocated_summary.append(entry)

    # Facility utilization: total kg received per facility
    facility_utilization: dict[str, float] = {}
    for a in result.allocations:
        facility_utilization[a.facility_id] = (
            facility_utilization.get(a.facility_id, 0.0) + a.quantity_kg
        )

    return AllocationReport(
        total_generated_kg=round(total_generated, 3),
        total_allocated_kg=round(total_allocated, 3),
        total_unallocated_kg=round(total_unallocated, 3),
        recovery_percentage=round(recovery_pct, 2),
        total_transport_cost=round(total_transport, 6),
        total_processing_cost=round(total_processing, 6),
        total_cost=round(result.total_cost, 6),
        solver_status=result.solver_status,
        unallocated_summary=unallocated_summary,
        facility_utilization=facility_utilization,
    )


def format_report_text(report: AllocationReport) -> str:
    """Return a plain-text summary of the report for logging or display."""
    lines = [
        "=== BloomLoop Allocation Report ===",
        f"Status          : {report.solver_status.upper()}",
        f"Total generated : {report.total_generated_kg:.3f} kg",
        f"Total allocated : {report.total_allocated_kg:.3f} kg",
        f"Unallocated     : {report.total_unallocated_kg:.3f} kg",
        f"Recovery rate   : {report.recovery_percentage:.1f}%",
        f"Transport cost  : {report.total_transport_cost:.4f}",
        f"Processing cost : {report.total_processing_cost:.4f}",
        f"Total cost      : {report.total_cost:.4f}",
    ]

    if report.unallocated_summary:
        lines.append("\nUnallocated batches:")
        for entry in report.unallocated_summary:
            lines.append(
                f"  [{entry['batch_id']}] {entry['quantity_kg']} kg — {entry['reason_text']}"
            )

    if report.facility_utilization:
        lines.append("\nFacility utilization:")
        for fid, kg in sorted(report.facility_utilization.items()):
            lines.append(f"  {fid}: {kg:.3f} kg received")

    return "\n".join(lines)
