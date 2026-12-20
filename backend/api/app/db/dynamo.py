"""DynamoDB storage (AWS or DynamoDB Local). Table names: <TABLE_PREFIX>-<table>."""
from __future__ import annotations

from decimal import Decimal
from typing import Any

import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

from app.db.base import TABLES, ConditionFailed, Write


def to_dynamo(value: Any) -> Any:
    """floats -> Decimal; drop None attributes (GSI key attributes must be absent, not NULL)."""
    if isinstance(value, bool):
        return value
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: to_dynamo(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [to_dynamo(v) for v in value]
    return value


def from_dynamo(value: Any) -> Any:
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, dict):
        return {k: from_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [from_dynamo(v) for v in value]
    if isinstance(value, set):
        return [from_dynamo(v) for v in value]
    return value


class DynamoDatabase:
    def __init__(self, prefix: str, region: str, endpoint_url: str | None = None) -> None:
        self._prefix = prefix
        self._resource = boto3.resource("dynamodb", region_name=region, endpoint_url=endpoint_url)
        self._client = self._resource.meta.client

    def table_name(self, table: str) -> str:
        return f"{self._prefix}-{table}"

    def _table(self, table: str):
        return self._resource.Table(self.table_name(table))

    def get(self, table: str, key: str) -> dict | None:
        resp = self._table(table).get_item(Key={TABLES[table].pk: key}, ConsistentRead=True)
        item = resp.get("Item")
        return from_dynamo(item) if item else None

    def query(self, table: str, index: str, value: str, *, descending: bool = False) -> list[dict]:
        idx = TABLES[table].index(index)
        kwargs: dict[str, Any] = {
            "IndexName": index,
            "KeyConditionExpression": Key(idx.pk).eq(value),
            "ScanIndexForward": not descending,
        }
        items: list[dict] = []
        while True:
            resp = self._table(table).query(**kwargs)
            items.extend(from_dynamo(i) for i in resp.get("Items", []))
            if "LastEvaluatedKey" not in resp:
                return items
            kwargs["ExclusiveStartKey"] = resp["LastEvaluatedKey"]

    def scan(self, table: str) -> list[dict]:
        kwargs: dict[str, Any] = {}
        items: list[dict] = []
        while True:
            resp = self._table(table).scan(**kwargs)
            items.extend(from_dynamo(i) for i in resp.get("Items", []))
            if "LastEvaluatedKey" not in resp:
                return items
            kwargs["ExclusiveStartKey"] = resp["LastEvaluatedKey"]

    def _put_request(self, w: Write) -> tuple[dict, int]:
        pk = TABLES[w.table].pk
        expected = w.item.get("version", 0)
        new_version = expected + 1
        item = to_dynamo({**w.item, "version": new_version})
        if expected == 0:
            cond = {"ConditionExpression": "attribute_not_exists(#pk)", "ExpressionAttributeNames": {"#pk": pk}}
        else:
            cond = {
                "ConditionExpression": "#v = :v",
                "ExpressionAttributeNames": {"#v": "version"},
                "ExpressionAttributeValues": {":v": expected},
            }
        return {"TableName": self.table_name(w.table), "Item": item, **cond}, new_version

    def write(self, table: str, item: dict) -> int:
        req, version = self._put_request(Write(table, item))
        try:
            self._client.put_item(**req)
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                raise ConditionFailed(str(exc)) from exc
            raise
        return version

    def transact(self, writes: list[Write]) -> list[int]:
        if len(writes) == 1:
            return [self.write(writes[0].table, writes[0].item)]
        # resource.meta.client marshals native Python types itself (no TypeSerializer needed).
        items, versions = [], []
        for w in writes:
            req, version = self._put_request(w)
            items.append({"Put": req})
            versions.append(version)
        try:
            self._client.transact_write_items(TransactItems=items)
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "TransactionCanceledException":
                raise ConditionFailed(str(exc)) from exc
            raise
        return versions
