"""Storage abstraction shared by the in-memory and DynamoDB backends.

Every item carries an integer ``version``. Writes are optimistic:
- version == 0  -> create; fails if the key already exists
- version == n  -> replace; fails unless the stored version is still n
The stored version becomes n + 1. ``transact`` applies several writes atomically.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Protocol


class ConditionFailed(Exception):
    """A versioned write lost a race (or a create hit an existing key)."""


@dataclass(frozen=True)
class IndexSpec:
    name: str
    pk: str
    sk: str | None = None


@dataclass(frozen=True)
class TableSpec:
    name: str
    pk: str
    indexes: tuple[IndexSpec, ...] = field(default_factory=tuple)

    def index(self, name: str) -> IndexSpec:
        for idx in self.indexes:
            if idx.name == name:
                return idx
        raise KeyError(f"{self.name} has no index {name}")


# Keep in sync with infra/template.yaml.
TABLES: dict[str, TableSpec] = {
    t.name: t
    for t in (
        TableSpec("users", "user_id"),
        TableSpec("events", "event_id", (IndexSpec("by_owner", "owner_id", "date"),)),
        TableSpec(
            "batches",
            "batch_id",
            (
                IndexSpec("by_event", "event_id", "created_at"),
                IndexSpec("by_status", "status", "available_until"),
            ),
        ),
        TableSpec("partners", "partner_id", (IndexSpec("by_owner", "owner_id", "created_at"),)),
        TableSpec("collectors", "collector_id", (IndexSpec("by_owner", "owner_id", "created_at"),)),
        TableSpec(
            "collections",
            "collection_id",
            (
                IndexSpec("by_batch", "batch_id", "created_at"),
                IndexSpec("by_event", "event_id", "created_at"),
                IndexSpec("by_partner", "partner_id", "window_start"),
                IndexSpec("by_collector", "collector_id", "window_start"),
                IndexSpec("by_status", "status", "window_start"),
            ),
        ),
        TableSpec(
            "recovery_records",
            "recovery_id",
            (
                IndexSpec("by_collection", "collection_id", "created_at"),
                IndexSpec("by_partner", "partner_id", "created_at"),
            ),
        ),
        TableSpec("allocation_runs", "run_id", (IndexSpec("by_kind", "kind", "created_at"),)),
    )
}


@dataclass
class Write:
    table: str
    item: dict


class Database(Protocol):
    def get(self, table: str, key: str) -> dict | None: ...

    def query(
        self, table: str, index: str, value: str, *, descending: bool = False
    ) -> list[dict]: ...

    def scan(self, table: str) -> list[dict]: ...

    def write(self, table: str, item: dict) -> int:
        """Versioned create/replace. Returns the new version."""
        ...

    def transact(self, writes: list[Write]) -> list[int]:
        """Atomically apply versioned writes. Returns new versions in order."""
        ...
