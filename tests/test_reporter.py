"""
Tests for optimization/reporter.py — statistics and report formatting.
"""

from __future__ import annotations

from optimization.models import AllocationEdge, AllocationResult, UnallocatedBatch
from optimization.reporter import AllocationReport, build_report, format_report_text
from tests.conftest import make_batch


def _make_result(
    allocations: list[AllocationEdge] | None = None,
    unallocated: list[UnallocatedBatch] | None = None,
    total_cost: float = 0.0,
    status: str = "optimal",
) -> AllocationResult:
    return AllocationResult(
        allocations=allocations or [],
        unallocated_batches=unallocated or [],
        total_cost=total_cost,
        solver_status=status,
    )


class TestBuildReport:
    def test_full_allocation_100_percent_recovery(self):
        """All 10 kg allocated → recovery percentage = 100%."""
        b = make_batch("b1", quantity_kg=10.0)
        result = _make_result(
            allocations=[
                AllocationEdge(
                    batch_id="b1",
                    facility_id="f1",
                    quantity_kg=10.0,
                    transport_cost=20.0,
                    processing_cost=10.0,
                )
            ],
            total_cost=30.0,
            status="optimal",
        )
        report = build_report(result, [b])

        assert report.total_generated_kg == 10.0
        assert report.total_allocated_kg == 10.0
        assert report.total_unallocated_kg == 0.0
        assert report.recovery_percentage == 100.0
        assert report.total_transport_cost == 20.0
        assert report.total_processing_cost == 10.0

    def test_partial_allocation_recovery_below_100(self):
        """5 kg allocated out of 10 → 50% recovery."""
        b = make_batch("b1", quantity_kg=10.0)
        result = _make_result(
            allocations=[
                AllocationEdge(
                    batch_id="b1",
                    facility_id="f1",
                    quantity_kg=5.0,
                    transport_cost=5.0,
                    processing_cost=5.0,
                )
            ],
            unallocated=[UnallocatedBatch(batch_id="b1", quantity_kg=5.0, reason="capacity_exceeded")],
            total_cost=10.0,
            status="partial",
        )
        report = build_report(result, [b])

        assert report.recovery_percentage == 50.0
        assert report.total_unallocated_kg == 5.0

    def test_zero_batches_zero_recovery(self):
        """No batches → 0% recovery, no division by zero."""
        result = _make_result(status="empty")
        report = build_report(result, [])

        assert report.recovery_percentage == 0.0
        assert report.total_generated_kg == 0.0

    def test_facility_utilization_aggregated(self):
        """Multiple edges to same facility are summed in facility_utilization."""
        b1 = make_batch("b1", quantity_kg=5.0)
        b2 = make_batch("b2", quantity_kg=3.0)
        result = _make_result(
            allocations=[
                AllocationEdge(batch_id="b1", facility_id="f1", quantity_kg=5.0,
                                transport_cost=5.0, processing_cost=5.0),
                AllocationEdge(batch_id="b2", facility_id="f1", quantity_kg=3.0,
                                transport_cost=3.0, processing_cost=3.0),
            ],
            total_cost=16.0,
        )
        report = build_report(result, [b1, b2])

        assert abs(report.facility_utilization["f1"] - 8.0) < 0.001

    def test_unallocated_summary_includes_reason_text(self):
        """Each unallocated entry includes a human-readable reason_text."""
        b = make_batch("b1", quantity_kg=10.0)
        result = _make_result(
            unallocated=[UnallocatedBatch(batch_id="b1", quantity_kg=10.0,
                                          reason="no_compatible_facility")],
            total_cost=0.0,
            status="partial",
        )
        report = build_report(result, [b])

        assert len(report.unallocated_summary) == 1
        entry = report.unallocated_summary[0]
        assert "reason_text" in entry
        assert len(entry["reason_text"]) > 10  # not an empty string


class TestFormatReportText:
    def test_format_contains_key_fields(self):
        """Formatted text includes status, recovery rate, and total cost."""
        b = make_batch("b1", quantity_kg=10.0)
        result = _make_result(
            allocations=[
                AllocationEdge(batch_id="b1", facility_id="f1", quantity_kg=10.0,
                                transport_cost=5.0, processing_cost=5.0)
            ],
            total_cost=10.0,
        )
        report = build_report(result, [b])
        text = format_report_text(report)

        assert "OPTIMAL" in text.upper()
        assert "100.0%" in text
        assert "10.0000" in text or "10.000" in text
