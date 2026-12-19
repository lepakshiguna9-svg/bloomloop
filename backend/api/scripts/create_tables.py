"""Create DynamoDB tables from app.db.base.TABLES (for DynamoDB Local).

On AWS, tables are created by infra/template.yaml instead.
Usage (from backend/api):
  $env:STORAGE_BACKEND="dynamodb"; $env:DYNAMODB_ENDPOINT_URL="http://localhost:8001"
  python -m scripts.create_tables
"""
from __future__ import annotations

import boto3

from app.config import get_settings
from app.db.base import TABLES


def create_all(client, prefix: str) -> None:
    existing = set(client.list_tables()["TableNames"])
    for spec in TABLES.values():
        name = f"{prefix}-{spec.name}"
        if name in existing:
            print(f"exists  {name}")
            continue
        attrs = {spec.pk}
        gsis = []
        for idx in spec.indexes:
            attrs.add(idx.pk)
            schema = [{"AttributeName": idx.pk, "KeyType": "HASH"}]
            if idx.sk:
                attrs.add(idx.sk)
                schema.append({"AttributeName": idx.sk, "KeyType": "RANGE"})
            gsis.append({"IndexName": idx.name, "KeySchema": schema, "Projection": {"ProjectionType": "ALL"}})
        kwargs = dict(
            TableName=name,
            BillingMode="PAY_PER_REQUEST",
            KeySchema=[{"AttributeName": spec.pk, "KeyType": "HASH"}],
            AttributeDefinitions=[{"AttributeName": a, "AttributeType": "S"} for a in sorted(attrs)],
        )
        if gsis:
            kwargs["GlobalSecondaryIndexes"] = gsis
        client.create_table(**kwargs)
        print(f"created {name}")


def main() -> None:
    s = get_settings()
    if not s.dynamodb_endpoint_url:
        raise SystemExit("Refusing to run without DYNAMODB_ENDPOINT_URL (AWS tables come from SAM)")
    client = boto3.client(
        "dynamodb",
        region_name=s.aws_region,
        endpoint_url=s.dynamodb_endpoint_url,
        aws_access_key_id="local",  # DynamoDB Local accepts any credentials
        aws_secret_access_key="local",
    )
    create_all(client, s.table_prefix)


if __name__ == "__main__":
    main()
