"""In-process storage for local development. Data is lost on restart."""
from __future__ import annotations

import copy
import threading

from app.db.base import TABLES, ConditionFailed, Write


class MemoryDatabase:
    def __init__(self) -> None:
        self._data: dict[str, dict[str, dict]] = {name: {} for name in TABLES}
        self._lock = threading.RLock()

    def get(self, table: str, key: str) -> dict | None:
        with self._lock:
            item = self._data[table].get(key)
            return copy.deepcopy(item) if item else None

    def query(self, table: str, index: str, value: str, *, descending: bool = False) -> list[dict]:
        idx = TABLES[table].index(index)
        with self._lock:
            rows = [copy.deepcopy(i) for i in self._data[table].values() if i.get(idx.pk) == value]
        if idx.sk:
            rows = [r for r in rows if r.get(idx.sk) is not None]  # sparse, like DynamoDB
            rows.sort(key=lambda r: str(r[idx.sk]), reverse=descending)
        return rows

    def scan(self, table: str) -> list[dict]:
        with self._lock:
            return [copy.deepcopy(i) for i in self._data[table].values()]

    def _check(self, table: str, item: dict) -> str:
        spec = TABLES[table]
        key = item[spec.pk]
        current = self._data[table].get(key)
        expected = item.get("version", 0)
        if expected == 0 and current is not None:
            raise ConditionFailed(f"{table}/{key} already exists")
        if expected != 0 and (current is None or current.get("version") != expected):
            raise ConditionFailed(f"{table}/{key} version mismatch")
        return key

    def write(self, table: str, item: dict) -> int:
        return self.transact([Write(table, item)])[0]

    def transact(self, writes: list[Write]) -> list[int]:
        with self._lock:
            keys = [self._check(w.table, w.item) for w in writes]
            versions = []
            for w, key in zip(writes, keys):
                stored = copy.deepcopy(w.item)
                stored["version"] = w.item.get("version", 0) + 1
                self._data[w.table][key] = {k: v for k, v in stored.items() if v is not None}
                versions.append(stored["version"])
            return versions
