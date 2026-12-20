# BloomLoop API (`backend/api`)

FastAPI backend for BloomLoop. It runs locally with no AWS account. On AWS it runs as one Lambda function behind API Gateway (see `infra/`).

## Run locally (Windows PowerShell)

```powershell
cd backend/api
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt

# One-time: read-only copy of Member 1's optimization engine (until their branch is merged).
# Run from the repo root:
#   git fetch origin
#   git archive --format=zip -o backend/api/.engine/engine.zip origin/feature/optimization-engine optimization
#   Expand-Archive -Force backend/api/.engine/engine.zip backend/api/.engine; Remove-Item backend/api/.engine/engine.zip

$env:SEED_ON_STARTUP = "true"      # Bangalore demo data in memory
.\.venv\Scripts\uvicorn app.main:app --reload --port 8080
```

- API docs: http://localhost:8080/docs. OpenAPI: http://localhost:8080/openapi.json
- Health: http://localhost:8080/health reports `"engine": "available"` when the optimizer was found.
- Data is in memory and resets on restart. For DynamoDB Local, see `.env.example` and `python -m scripts.create_tables`.

End-to-end check of the whole flow:

```powershell
.\.venv\Scripts\python -m scripts.smoke             # memory storage + local uploads
.\.venv\Scripts\python -m scripts.smoke --aws-mock  # DynamoDB + S3 + SNS code paths (moto)
```

### Local login (dev mode only)

```http
POST /v1/dev/token
{"user_id": "usr_priya", "role": "organizer"}
```

This returns `{"access_token": "...", "user": {...}}`. Send `Authorization: Bearer <token>` on every request. Seeded users:

- `usr_admin` (admin)
- `usr_priya` (organizer)
- `usr_meera` (decorator)
- `usr_green` and `usr_earth` (recyclers)
- `usr_ravi` and `usr_anil` (collectors)

This route exists only when `STAGE` is `local` or `test`.

## For the frontend (Member 2)

- **Types:** `npx openapi-typescript http://localhost:8080/openapi.json -o src/lib/api-types.ts`
- **Formats:** JSON uses snake_case. Timestamps are ISO-8601 UTC (`Z`). You may send any offset and the API converts it. Quantities are in kg. Coordinates are `{lat, lon}`.
- **Errors** all look like `{"error": {"code", "message", "details"}, "request_id"}`. Common codes:
  - `profile_not_found`: show onboarding.
  - `invalid_transition` (409): the action isn't allowed in the current status.
  - `validation_error` (422): bad input.
- **Auth on AWS:** sign in with Cognito (Amplify Auth). Send the **ID token** as `Authorization: Bearer <id_token>`. After the first sign-in, `GET /v1/me` returns 404 `profile_not_found`. Then call `POST /v1/me` with a role.
- **Dropdown values:** `GET /v1/reference` (public). Flower types must use these exact values.

### Evidence photo upload (same code locally and on AWS)

```ts
const grant = await api.post(`/v1/collections/${id}/evidence`, { stage: "pickup", content_type: file.type });
const form = new FormData();
Object.entries(grant.fields).forEach(([k, v]) => form.append(k, v as string));
form.append("file", file);                       // must be last
await fetch(grant.url, { method: "POST", body: form });   // no Authorization header
await api.post(`/v1/collections/${id}/collect`, { collected_kg: 48.5, evidence_ids: [grant.evidence_id] });
```

Allowed types are JPEG, PNG, WebP and PDF, up to 10 MB. The upload grant expires after 5 minutes.

## Endpoints

Roles: **O** = organizer or decorator, **R** = recycler, **C** = collector, **A** = admin. Admins can call every endpoint.

| Module | Method & path | Who |
|---|---|---|
| System | `GET /health`, `GET /v1/reference` | public |
| Users | `GET/POST/PATCH /v1/me` · `GET /v1/users` · `PUT /v1/users/{id}/role` | any / A |
| BloomForecast | `POST /v1/forecast` | O |
| Events | `POST/GET /v1/events` · `GET/PATCH /v1/events/{id}` | O (own) |
| Flower batches | `POST/GET /v1/events/{id}/batches` · `GET/PATCH /v1/batches/{id}` · `POST /v1/batches/{id}/cancel` · `GET /v1/batches?status=` (A) | O (own) |
| CapacityMatch | `GET /v1/batches/{id}/matches` | O (own) |
| Partners | `POST /v1/partners` (R) · `GET /v1/partners[?mine=true]` (any) · `GET /v1/partners/{id}` · `PATCH /v1/partners/{id}` (R own) | |
| Collectors | `POST /v1/collectors` · `GET /v1/collectors/me` · `GET/PATCH /v1/collectors/{id}` (C own) · `GET /v1/collectors` (A) | |
| BloomOptimize | `POST /v1/allocation-runs` `{"mode": "preview" \| "commit"}` · `GET /v1/allocation-runs[/{id}]` | A |
| BloomSimulator | `POST /v1/simulations` `{"disabled_partner_ids": [...], "capacity_overrides": {...}}` | A |
| BloomCollect | `GET /v1/collections[?status=]` (role-filtered) · `GET /v1/collections/{id}` · `POST .../claim` (C) · `POST .../assign` (A) · `PATCH .../schedule` (C) · `POST .../cancel` (A) | |
| BloomTrace | `POST .../evidence` · `POST .../collect` (C, pickup photo) · `POST .../deliver` (R, intake photo) · `POST .../recovery` (R) · `GET /v1/recovery-records[/{id}]` · `POST /v1/recovery-records/{id}/verify` (A) | |
| BloomImpact | `GET /v1/analytics/summary?from=&to=` (scoped by role) · `GET /v1/analytics/events/{id}` (O) | |

### Status lifecycles

- **Batch:** `declared → partially_allocated → allocated → collected → processed`. A batch can also become `expired` (deadline passed) or `cancelled`.
- **Collection:**
  - The main path is `pending_assignment → scheduled → collected → delivered → processed`.
  - Collector assignment happens automatically on commit, through `claim`, or through admin `assign`.
  - `cancel` is admin-only and only works before pickup. It returns the kg to the batch and the partner.
- **Recovery record:** created with `verified=false`. An admin verifies it.

## Integration with the optimization engine (Member 1)

`app/services/engine.py` is the only module that imports `optimization`. The backend:

- **Batches:** sends open batches as `WasteBatch`, with `quantity_kg` set to `remaining_kg`.
- **Partners:** sends partners with capacity left as `RecoveryFacility`, with `capacity_kg` set to `available_capacity_kg`.
- **Transport costs:** computes `TransportCost` from road distance (haversine × `ROAD_FACTOR`) × `TRANSPORT_RATE_PER_KG_KM`. Pairs are only included when the venue is inside the partner's `service_area.radius_km`.
- **Solver output:** stores the result of `solve()` and `build_report()` on the allocation run. On commit, each `AllocationEdge` becomes one collection.

The engine is found in one of these places, checked in this order:

1. `ENGINE_PATH`
2. any parent folder that contains `optimization/` (the repo root after merge, or `/var/task` on Lambda)
3. `backend/api/.engine/`

## Layout

```
app/
  main.py            app factory, middleware, error envelope
  lambda_handler.py  Mangum (HTTP) + EventBridge scheduler entry
  config.py          env-driven settings + safety guards
  auth/              Cognito claims / dev tokens, role checks
  db/                storage interface, memory + DynamoDB implementations, table specs
  schemas/           request/response models (the API contract)
  services/          business logic (forecast, matching, engine, allocation, collections, recovery, analytics, notify)
  storage.py         evidence store: S3 presigned POST / signed local uploads
  routers/           HTTP routes
  jobs.py            scheduled job (expire batches, optional auto-allocation)
scripts/             seed, smoke, create_tables (DynamoDB Local), make_admin
```
