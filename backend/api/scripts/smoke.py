"""End-to-end smoke run of the demo flow against an in-process app (memory storage).

Register event -> forecast -> declare waste -> match -> optimize (preview, commit)
-> claim/schedule pickup -> upload pickup photo -> collect -> intake photo -> deliver
-> recovery record -> verify -> impact report. Also checks key permission rules.

Usage (from backend/api):
  python -m scripts.smoke              # memory storage + local uploads
  python -m scripts.smoke --aws-mock   # DynamoDB + S3 + SNS code paths, mocked with moto
"""
from __future__ import annotations

import os
import sys
import tempfile
from datetime import timedelta

AWS_MOCK = "--aws-mock" in sys.argv
os.environ.update(STAGE="test", AUTH_MODE="dev", PUBLIC_BASE_URL="http://testserver",
                  LOCAL_UPLOAD_DIR=tempfile.mkdtemp())
if AWS_MOCK:
    import boto3
    from moto import mock_aws

    os.environ.update(AWS_ACCESS_KEY_ID="testing", AWS_SECRET_ACCESS_KEY="testing", AWS_DEFAULT_REGION="ap-south-1",
                      STORAGE_BACKEND="dynamodb", TABLE_PREFIX="bloomloop-mock", EVIDENCE_BACKEND="s3",
                      EVIDENCE_BUCKET="bloomloop-mock-evidence", NOTIFY_BACKEND="sns")
    _mock = mock_aws()
    _mock.start()
    from scripts.create_tables import create_all

    create_all(boto3.client("dynamodb", region_name="ap-south-1"), "bloomloop-mock")
    boto3.client("s3", region_name="ap-south-1").create_bucket(
        Bucket="bloomloop-mock-evidence", CreateBucketConfiguration={"LocationConstraint": "ap-south-1"})
    os.environ["NOTIFY_TOPIC_ARN"] = boto3.client("sns", region_name="ap-south-1").create_topic(
        Name="bloomloop-mock")["TopicArn"]
else:
    os.environ.update(STORAGE_BACKEND="memory", EVIDENCE_BACKEND="local")

from fastapi.testclient import TestClient  # noqa: E402

from app.core.util import utcnow  # noqa: E402
from app.main import create_app  # noqa: E402
from scripts.seed import seed  # noqa: E402

client = TestClient(create_app())
print("seed", seed())
JPEG = b"\xff\xd8\xff\xe0" + b"0" * 2048


def token(user_id: str, role: str) -> dict:
    r = client.post("/v1/dev/token", json={"user_id": user_id, "role": role})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def call(method: str, path: str, headers: dict, expect: int = 200, **kw):
    r = client.request(method, path, headers=headers, **kw)
    assert r.status_code == expect, f"{method} {path} -> {r.status_code} (expected {expect}): {r.text}"
    return r.json() if r.content else None


def upload(headers: dict, collection_id: str, stage: str) -> str:
    grant = call("POST", f"/v1/collections/{collection_id}/evidence", headers,
                 json={"stage": stage, "content_type": "image/jpeg"})
    if AWS_MOCK:
        import requests  # moto intercepts requests to S3

        r = requests.post(grant["url"], data=grant["fields"], files={"file": ("photo.jpg", JPEG, "image/jpeg")},
                          timeout=30)
        assert r.status_code in (200, 204), r.text
    else:
        r = client.post(grant["url"].replace("http://testserver", ""), data=grant["fields"],
                        files={"file": ("photo.jpg", JPEG, "image/jpeg")})
        assert r.status_code == 204, r.text
    return grant["evidence_id"]


def main() -> None:
    assert client.get("/health").json()["engine"] == "available"
    admin, priya = token("usr_admin", "admin"), token("usr_priya", "organizer")
    green, ravi = token("usr_green", "recycler"), token("usr_ravi", "collector")
    meera = token("usr_meera", "decorator")

    # Auth basics
    call("GET", "/v1/events", {}, 401)
    call("POST", "/v1/allocation-runs", priya, 403, json={"mode": "preview"})

    # Forecast + new event + declaration
    fc = call("POST", "/v1/forecast", priya, json={"guest_count": 400, "decor": {"level": "heavy", "items": {"garlands": 20}}})
    print("forecast", fc["estimated_waste_kg"], "kg", fc["range_kg"])
    start = utcnow() + timedelta(hours=2)
    ev = call("POST", "/v1/events", priya, 201, json={
        "name": "Smoke Wedding", "venue": "Palace Grounds Hall C", "location": {"lat": 13.0059, "lon": 77.5920},
        "date": start.date().isoformat(), "guest_count": 400, "decor": {"level": "heavy", "items": {"garlands": 20}}})
    b = call("POST", f"/v1/events/{ev['event_id']}/batches", priya, 201, json={
        "flower_types": ["Rose", "marigold"], "condition": "fresh", "quantity_kg": 12.5,
        "available_from": start.isoformat(), "available_until": (start + timedelta(hours=10)).isoformat()})
    assert b["flower_types"] == ["rose", "marigold"] and b["status"] == "declared"
    call("GET", f"/v1/batches/{b['batch_id']}", meera, 404)  # other organizer can't see it
    assert call("GET", f"/v1/events/{ev['event_id']}", priya)["actual_waste_kg"] == 12.5

    matches = call("GET", f"/v1/batches/{b['batch_id']}/matches", priya)
    print("matches", [(m["name"], m["compatible"], m["distance_km"]) for m in matches[:3]])

    # Optimize
    preview = call("POST", "/v1/allocation-runs", admin, json={"mode": "preview"})
    print("preview", preview["solver_status"], preview["report"]["total_allocated_kg"], "kg allocated,",
          len(preview["unallocated"]), "unallocated")
    commit = call("POST", "/v1/allocation-runs", admin, 201, json={"mode": "commit"})
    assert commit["collection_ids"] and not commit["conflicts"], commit
    again = call("POST", "/v1/allocation-runs", admin, json={"mode": "preview"})
    assert not again["allocations"], "committed kg must not be re-allocated"

    # Pick a collection that the seeded recycler usr_green owns
    cols = call("GET", "/v1/collections", green)
    assert cols, "usr_green should own at least one planned collection"
    col = cols[0]
    cid = col["collection_id"]
    print("collection", cid, col["status"], col["quantity_kg"], "kg ->", col["dropoff_location"]["label"])

    if col["status"] == "pending_assignment":
        col = call("POST", f"/v1/collections/{cid}/assign", admin,
                   json={"collector_id": call("GET", "/v1/collectors/me", ravi)["collector_id"]})
    collector_hdr = ravi if col["collector_id"] == call("GET", "/v1/collectors/me", ravi)["collector_id"] else token("usr_anil", "collector")

    call("PATCH", f"/v1/collections/{cid}/schedule", collector_hdr, json={"pickup_time": col["window_start"]})
    call("POST", f"/v1/collections/{cid}/collect", collector_hdr, 422,
         json={"collected_kg": 1, "evidence_ids": ["evd_missing"]})
    call("POST", f"/v1/collections/{cid}/deliver", green, 409, json={"received_kg": 1, "evidence_ids": ["x"]})
    pickup_photo = upload(collector_hdr, cid, "pickup")
    col = call("POST", f"/v1/collections/{cid}/collect", collector_hdr,
               json={"collected_kg": col["quantity_kg"], "evidence_ids": [pickup_photo]})
    assert col["status"] == "collected" and col["evidence_url"]
    if not AWS_MOCK:
        assert client.get(col["evidence_url"].replace("http://testserver", "")).status_code == 200

    intake_photo = upload(green, cid, "intake")
    col = call("POST", f"/v1/collections/{cid}/deliver", green,
               json={"received_kg": col["collected_kg"], "evidence_ids": [intake_photo]})
    assert col["status"] == "delivered"
    rec = call("POST", f"/v1/collections/{cid}/recovery", green, 201,
               json={"processed_kg": col["received_kg"], "output_type": "compost", "output_quantity_kg": 4})
    assert call("GET", f"/v1/collections/{cid}", green)["status"] == "processed"
    call("POST", f"/v1/recovery-records/{rec['recovery_id']}/verify", green, 403, json={"verified": True})
    rec = call("POST", f"/v1/recovery-records/{rec['recovery_id']}/verify", admin, json={"verified": True})
    assert rec["verified"]

    # Simulation + impact
    b2 = call("POST", f"/v1/events/{ev['event_id']}/batches", priya, 201, json={
        "flower_types": ["rose"], "condition": "wilting", "quantity_kg": 8,
        "available_from": start.isoformat(), "available_until": (start + timedelta(hours=8)).isoformat()})
    best = next(m for m in call("GET", f"/v1/batches/{b2['batch_id']}/matches", priya) if m["compatible"])
    sim = call("POST", "/v1/simulations", admin, json={"disabled_partner_ids": [best["partner_id"]],
                                                       "batch_ids": [b2["batch_id"]]})
    print("simulate: without", best["name"], "cost delta", sim["cost_delta"],
          "newly unallocated", len(sim["newly_unallocated"]))
    impact = call("GET", "/v1/analytics/summary", admin)
    print("impact", {k: impact[k] for k in ("declared_kg", "allocated_kg", "collected_kg", "processed_kg",
                                            "verified_kg", "recovery_rate_pct", "forecast_accuracy_pct")})
    assert impact["processed_kg"] > 0
    mine = call("GET", "/v1/analytics/summary", priya)
    assert mine["scope"] == "my_events"
    print("SMOKE OK")


if __name__ == "__main__":
    main()
