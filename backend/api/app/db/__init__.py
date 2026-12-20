from __future__ import annotations

from functools import lru_cache

from app.config import get_settings
from app.db.base import TABLES, ConditionFailed, Database, Write

__all__ = ["TABLES", "ConditionFailed", "Database", "Write", "get_db"]


@lru_cache
def get_db() -> Database:
    s = get_settings()
    if s.storage_backend == "dynamodb":
        from app.db.dynamo import DynamoDatabase

        return DynamoDatabase(s.table_prefix, s.aws_region, s.dynamodb_endpoint_url)
    from app.db.memory import MemoryDatabase

    return MemoryDatabase()
