"""
BloomLoop Optimization Engine
==============================
Minimum-cost flow based floral waste allocation.

Public interface (import these from your backend):
    from optimization.solver import solve
    from optimization.simulator import simulate
    from optimization.reporter import build_report
"""

from optimization.solver import solve
from optimization.simulator import simulate
from optimization.reporter import build_report

__all__ = ["solve", "simulate", "build_report"]
