# BloomLoop Backend — Team API Reference

**Owner:** Member 3 (Backend & AWS) · **Code:** `backend/api/`, `infra/` · **API version:** v0.1

**Status:** runs locally. Not deployed to AWS yet; the AWS URL and Cognito IDs will be added here after the first deploy.

The live, always-current contract is the OpenAPI schema at `/docs` and `/openapi.json`. This file summarises it for the team.

---

## 1. Who should read what

| Team member | Sections |
|---|---|
| Member 1 (Optimization) | 2, 8, 9 |
| Member 2 (Frontend) | 2, 3, 4, 5, 6, 7 |
| Member 4 (Data, Testing, Docs) | 2, 3, 4, 6, 7, 10 |

---

## 2. Local server

| Item | Value |
|---|---|
| Base URL | `http://localhost:8080` |
| Interactive docs | `http://localhost:8080/docs` |
| OpenAPI schema | `http://localhost:8080/openapi.json` |
| Health check | `http://localhost:8080/health` (shows `"engine": "available"` when the optimizer is found) |
| Allowed browser origin | `http://localhost:3000` (change with `CORS_ORIGINS`) |
| Storage | In memory; resets on restart |
| Demo data | Loaded at startup when `SEED_ON_STARTUP=true` |

**Start the server** (Windows PowerShell, from `backend/api`):

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
$env:SEED_ON_STARTUP = "true"
.\.venv\Scripts\uvicorn app.main:app --port 8080
```

The optimizer setup (one-time) is in `backend/api/README.md`.

**Run the end-to-end check:**

```powershell
.\.venv\Scripts\python -m scripts.smoke             # memory storage
.\.venv\Scripts\python -m scripts.smoke --aws-mock  # DynamoDB + S3 + SNS, mocked
```

**Generate TypeScript types** (frontend):

```bash
npx openapi-typescript http://localhost:8080/openapi.json -o src/lib/api-types.ts
```

---

## 3. Authentication

Every endpoint needs `Authorization: Bearer <token>`, except `/health`, `/v1/reference`, `/docs` and `/openapi.json`.

`POST /v1/dev/token` is also unauthenticated, but it exists only locally. It is mounted only when `STAGE` is `local` or `test`, and it returns 404 unless `AUTH_MODE=dev`. It is not available on AWS.

### 3.1 Local vs AWS

| | Local | AWS |
|---|---|---|
| How to get a token | `POST /v1/dev/token` | Cognito sign-in (Amplify Auth) |
| Which token to send | `access_token` from the response | Cognito **ID token** |
| Who checks the token | The API (HS256, locally signed) | API Gateway, before the Lambda runs |
| Dev login route | Available, no token needed | Not mounted |

The app refuses to start with dev login when `STAGE` is anything other than `local` or `test`.

### 3.2 Local login example

This call needs no `Authorization` header.

```http
POST /v1/dev/token
Content-Type: application/json

{"user_id": "usr_priya", "role": "organizer"}
```

```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "Bearer",
  "expires_in": 43200,
  "user": { "user_id": "usr_priya", "role": "organizer", "display_name": "Priya Sharma", "...": "..." }
}
```

### 3.3 Seeded local users

| User ID | Role | Organisation |
|---|---|---|
| `usr_admin` | admin | BloomLoop Coordinator |
| `usr_priya` | organizer | Palace Grounds Hall B |
| `usr_meera` | decorator | Meera Wedding Decor |
| `usr_green` | recycler | GreenCycle Recovery (owns GreenCycle Composting, FloraGas Biodigester) |
| `usr_earth` | recycler | EarthWorm Collective (owns Artisan Dried Blends, EarthWorm Vermicompost, Temple Garland Reuse) |
| `usr_ravi` | collector | Ravi Logistics (400 kg vehicle, 35 km radius) |
| `usr_anil` | collector | QuickHaul (150 kg vehicle, 20 km radius) |

### 3.4 Roles and rules

| Role | Who it is | Can self-select at onboarding |
|---|---|---|
| `organizer` | Venue / event organiser | Yes |
| `decorator` | Decorator / event planner (same permissions as organizer) | Yes |
| `recycler` | Recycler / processing partner | Yes |
| `collector` | Collection / logistics partner | Yes |
| `admin` | BloomLoop coordinator | **No.** Granted only by an operator (`scripts/make_admin.py`) or an existing admin (`PUT /v1/users/{user_id}/role`) |

- **First login:** a new user gets `GET /v1/me` → 404 `profile_not_found`. Every other signed-in endpoint returns 403 `profile_not_found` until onboarding. Show onboarding, then call `POST /v1/me` with a role.
- **No self-registration as admin:**
  - `POST /v1/me` accepts only `organizer`, `decorator`, `recycler` or `collector`. Sending `"role": "admin"` returns 422 `validation_error`.
  - Users can't change their own role afterwards. A second `POST /v1/me` returns 409 `profile_exists`. `PATCH /v1/me` has no `role` field, so sending one returns 422.
  - Local exception: `POST /v1/dev/token` accepts any role, including `admin`, for testing. That route does not exist on AWS.
- **Roles are stored in the database**, not in the token, so a role change takes effect immediately.
- **Ownership:** requesting another user's event, batch, partner or collector returns **404**, not 403.
- **Partner and collector verification:** new recovery partners and collector profiles start with `is_verified: false`.
  - An admin approves them with `POST /v1/partners/{id}/verify` or `POST /v1/collectors/{id}/verify`.
  - Unverified partners receive no allocations. Unverified collectors can't see, claim or be assigned pickups.
  - If the owner later changes a partner's name, type, address or service area, or a collector's name or base location, it goes back to unverified.
  - Owners can't verify themselves: the update endpoints have no `is_verified` field.
- **Private fields:** non-owners don't see a partner's `owner_id`, `contact_phone` or verification notes.
- **Passwords (AWS):** Cognito requires at least 10 characters with upper case, lower case, a number and a symbol. Users can turn on authenticator-app MFA (optional).

### 3.5 Permission matrix

| Capability | Organizer / Decorator | Recycler | Collector | Admin |
|---|---|---|---|---|
| Forecast, events, batches | Own only | — | — | All |
| See partner list | Yes (no phone numbers) | Yes | Yes | Yes |
| Create / edit partners | — | Own | — | All |
| Collector profile | — | — | Own (one per user) | All |
| Run optimization / simulation | — | — | — | Yes |
| See collections | For own events | For own partners | Assigned + claimable | All |
| Claim, schedule, collect | — | — | Assigned or claimable | Yes |
| Deliver (intake), record recovery | — | Own partners | — | Yes |
| Assign / cancel collections | — | — | — | Yes |
| Verify recovery records | — | — | — | Yes |
| Impact summary | Own events | Own partners | Own collections | Global |

---

## 4. Conventions

| Topic | Rule |
|---|---|
| JSON field names | snake_case |
| Timestamps | ISO-8601. Responses are UTC with `Z`. Requests may use any offset (e.g. `+05:30`); a timezone is required |
| Dates | `YYYY-MM-DD` |
| Quantities | kilograms (`*_kg`) |
| Costs | INR (cost units used by the optimizer) |
| Coordinates | `{"lat": 13.0059, "lon": 77.5920}` |
| IDs | Prefixed: `evt_`, `bat_`, `par_`, `cop_` (collector), `col_` (collection), `rec_`, `run_`, `evd_` |
| Unknown request fields | Rejected with 422 |
| Flower types | Must be values from `GET /v1/reference`; input is lowercased (`"Rose"` → `"rose"`) |

### 4.1 Error format

All errors use this shape:

```json
{
  "error": { "code": "invalid_transition", "message": "Collection is 'scheduled'; cannot move to 'delivered'", "details": null },
  "request_id": "9f2c4e..."
}
```

| HTTP | Code | Meaning / what the UI should do |
|---|---|---|
| 401 | `unauthorized` | Missing or invalid token; sign in again |
| 403 | `profile_not_found` | Signed in but not onboarded, on any endpoint except `GET /v1/me`; show onboarding |
| 403 | `forbidden` | Role not allowed for this action |
| 404 | `profile_not_found` | Returned by `GET /v1/me` before onboarding; show onboarding |
| 404 | `not_found` | Doesn't exist or isn't yours |
| 409 | `invalid_transition` | Action not allowed in the current status |
| 409 | `concurrent_update` | Someone else changed it; reload and retry |
| 409 | `profile_exists`, `collector_exists`, `batch_locked`, `event_locked`, `recovery_exists` | Specific business-rule conflicts |
| 422 | `validation_error` | Bad input; `details` lists the fields |
| 422 | `collector_not_verified` | Admin tried to assign a collector that hasn't been verified |
| 422 | `evidence_content_mismatch` | Uploaded file's bytes don't match its declared type (e.g. not a real JPEG) |
| 503 | `engine_unavailable` | Optimizer not installed in this deployment |
| 500 | `internal_error` | Bug; report the `request_id` |

---

## 5. Endpoints

**Who:** **O** = organizer or decorator · **R** = recycler · **C** = collector · **A** = admin · Admins can call every endpoint.

### 5.1 System and users

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/health` | public | Status, storage mode, engine availability |
| GET | `/v1/reference` | public | Dropdown values: flower types, conditions, partner types, output types, roles, decor levels and items, evidence stages |
| GET | `/v1/me` | signed-in | Current profile (404 `profile_not_found` before onboarding) |
| POST | `/v1/me` | signed-in | Onboard as organizer, decorator, recycler or collector (`admin` is rejected with 422) |
| PATCH | `/v1/me` | signed-in | Update display name, organisation, phone |
| GET | `/v1/users` | A | List users |
| PUT | `/v1/users/{user_id}/role` | A | Change a user's role |
| POST | `/v1/dev/token` | public, local only (no token needed) | Get a dev token. Not mounted on AWS |

### 5.2 Forecast, events and batches

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/v1/forecast` | O | Waste estimate without creating an event |
| POST | `/v1/events` | O | Register an event (forecast is stored on it) |
| GET | `/v1/events` | O | List own events (admin: all) |
| GET | `/v1/events/{event_id}` | O own | Event detail |
| PATCH | `/v1/events/{event_id}` | O own | Edit (venue/location locked once collections exist) |
| POST | `/v1/events/{event_id}/batches` | O own | Declare floral waste |
| GET | `/v1/events/{event_id}/batches` | O own | Batches for an event |
| GET | `/v1/batches?status=` | A | All batches (coordinator view) |
| GET | `/v1/batches/{batch_id}` | O own | Batch detail |
| PATCH | `/v1/batches/{batch_id}` | O own | Edit while `declared` and unallocated |
| POST | `/v1/batches/{batch_id}/cancel` | O own | Cancel while `declared` |
| GET | `/v1/batches/{batch_id}/matches` | O own | Compatible partners with distance, capacity, cost per kg |

### 5.3 Partners and collectors

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/v1/partners` | R | Register a recovery partner |
| GET | `/v1/partners[?mine=true]` | signed-in | List partners |
| GET | `/v1/partners/{partner_id}` | signed-in | Partner detail |
| PATCH | `/v1/partners/{partner_id}` | R own | Update capacity, availability, accepted flowers/conditions, cost |
| POST | `/v1/collectors` | C | Create own collector profile (one per user) |
| GET | `/v1/collectors/me` | C | Own collector profile |
| GET | `/v1/collectors/{collector_id}` | C own | Collector detail |
| PATCH | `/v1/collectors/{collector_id}` | C own | Update availability, radius, vehicle |
| GET | `/v1/collectors` | A | List all collectors |
| POST | `/v1/partners/{partner_id}/verify` | A | Approve or revoke a partner: `{"verified": true, "note": "..."}` |
| POST | `/v1/collectors/{collector_id}/verify` | A | Approve or revoke a collector: `{"verified": true, "note": "..."}` |

### 5.4 Optimization and simulation

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/v1/allocation-runs` | A | `preview` (200, nothing changes) or `commit` (201, creates collections, reserves capacity, auto-assigns collectors) |
| GET | `/v1/allocation-runs` | A | Run history, newest first |
| GET | `/v1/allocation-runs/{run_id}` | A | Run detail |
| POST | `/v1/simulations` | A | What-if: disable partners or override capacity; nothing is saved |

### 5.5 Collections, evidence and recovery

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/v1/collections[?status=]` | signed-in | List, filtered by role |
| GET | `/v1/collections/{collection_id}` | participants | Detail, with photo view links |
| POST | `/v1/collections/{collection_id}/claim` | C | Take a `pending_assignment` collection |
| POST | `/v1/collections/{collection_id}/assign` | A | Assign or reassign a collector |
| PATCH | `/v1/collections/{collection_id}/schedule` | assigned C | Set `pickup_time` inside the window |
| POST | `/v1/collections/{collection_id}/evidence` | C (pickup), R (intake, processing) | Get a signed photo upload link |
| POST | `/v1/collections/{collection_id}/collect` | assigned C | Confirm pickup: weight + pickup photo |
| POST | `/v1/collections/{collection_id}/deliver` | R own | Confirm intake: weight + intake photo |
| POST | `/v1/collections/{collection_id}/recovery` | R own | Record processing outcome |
| POST | `/v1/collections/{collection_id}/cancel` | A | Cancel before pickup; returns kg to batch and partner |
| GET | `/v1/recovery-records` | O, R, A | List recovery records |
| GET | `/v1/recovery-records/{recovery_id}` | O, R, A | Detail |
| POST | `/v1/recovery-records/{recovery_id}/verify` | A | Mark verified |

### 5.6 Impact

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/v1/analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` | signed-in | Impact totals scoped by role (admin: global) |
| GET | `/v1/analytics/events/{event_id}` | O own | Impact for one event, with its collections |

---

## 6. Request examples

### 6.1 Onboard

```http
POST /v1/me
{"role": "organizer", "display_name": "Priya Sharma", "org_name": "Palace Grounds Hall B", "phone": "+919800000001"}
```

### 6.2 Forecast and register an event

```http
POST /v1/events
{
  "name": "Sharma-Iyer Wedding Reception",
  "venue": "Palace Grounds Hall B",
  "address": "Jayamahal Rd, Bengaluru",
  "location": {"lat": 13.0059, "lon": 77.5920},
  "date": "2026-12-20",
  "end_time": "2026-12-20T23:00:00+05:30",
  "guest_count": 600,
  "decor": {"level": "heavy", "items": {"garlands": 40, "centerpieces": 60, "stage_backdrops": 1, "mandaps": 1}}
}
```

The response includes `event_id`, `estimated_waste_kg`, `forecast` (`range_kg`, `method`, `breakdown`), `actual_waste_kg` and `status`. `POST /v1/forecast` takes only `guest_count` and `decor`.

| Decor item | Field |
|---|---|
| Garlands | `garlands` |
| Centerpieces | `centerpieces` |
| Stage backdrops | `stage_backdrops` |
| Mandaps | `mandaps` |
| Car decorations | `car_decorations` |
| Bouquets | `bouquets` |

`decor.level` is `light`, `medium` or `heavy`.

### 6.3 Declare waste

```http
POST /v1/events/{event_id}/batches
{
  "flower_types": ["rose", "marigold"],
  "condition": "fresh",
  "quantity_kg": 85,
  "available_from": "2026-12-20T23:30:00+05:30",
  "available_until": "2026-12-21T10:00:00+05:30",
  "notes": "Bagged near service gate"
}
```

Rules:
- `quantity_kg` must be greater than 0.
- `available_until` must be after `available_from` and in the future.

### 6.4 Register a partner

```http
POST /v1/partners
{
  "name": "GreenCycle Composting Unit",
  "partner_type": "compost",
  "address": "Electronic City Phase 1",
  "service_area": {"label": "Electronic City", "location": {"lat": 12.8452, "lon": 77.6602}, "radius_km": 50},
  "accepted_flowers": [],
  "accepted_conditions": ["fresh", "wilting", "dried", "damaged"],
  "capacity_kg": 60,
  "processing_cost_per_kg": 0.8
}
```

- An empty `accepted_flowers` list means the partner accepts all flower types.
- New partners start unverified and get no allocations until an admin calls `POST /v1/partners/{partner_id}/verify`.
- `available_capacity_kg` defaults to `capacity_kg`.

### 6.5 Register a collector

```http
POST /v1/collectors
{"name": "Ravi Logistics (Tata Ace)", "phone": "+919800000003", "base_location": {"lat": 12.9716, "lon": 77.5946},
 "service_radius_km": 35, "vehicle_capacity_kg": 400}
```

### 6.6 Run optimization

```http
POST /v1/allocation-runs
{"mode": "preview"}
```

Optional fields: `batch_ids` (limit the run to these batches) and `auto_assign_collectors` (default `true`).

The response includes:

| Field | Content |
|---|---|
| `solver_status` | `optimal`, `partial` or `empty` |
| `input_summary` | Counts of batches, partners and transport pairs, plus skipped items |
| `allocations[]` | `batch_id`, `partner_id`, `quantity_kg`, `distance_km`, `transport_cost`, `processing_cost` |
| `unallocated[]` | `batch_id`, `quantity_kg`, `reason`, `reason_text` |
| `report` | Totals, `recovery_percentage`, `facility_utilization` |
| `collection_ids` | Created collections (commit only) |
| `conflicts[]` | Edges skipped because data changed during the commit |

### 6.7 Simulate

```http
POST /v1/simulations
{"disabled_partner_ids": ["par_..."], "capacity_overrides": {"par_...": 100}}
```

The response has `baseline` and `scenario` (each with `solver_status`, `total_cost`, `allocated_kg`, `unallocated_kg`, `allocations`), plus `cost_delta` and `newly_unallocated`.

### 6.8 Collection steps

```http
PATCH /v1/collections/{collection_id}/schedule
{"pickup_time": "2026-12-20T19:00:00Z"}

POST /v1/collections/{collection_id}/collect
{"collected_kg": 48.5, "evidence_ids": ["evd_..."], "note": "2 bags damp"}

POST /v1/collections/{collection_id}/deliver
{"received_kg": 48.0, "evidence_ids": ["evd_..."]}

POST /v1/collections/{collection_id}/recovery
{"processed_kg": 48.0, "output_type": "compost", "output_quantity_kg": 18}

POST /v1/collections/{collection_id}/assign
{"collector_id": "cop_..."}

POST /v1/collections/{collection_id}/cancel
{"reason": "Venue rescheduled"}

POST /v1/recovery-records/{recovery_id}/verify
{"verified": true, "note": "Photos match weight log"}
```

| Step | Weight check |
|---|---|
| Collect | `collected_kg` ≤ 150% of the planned quantity |
| Deliver | `received_kg` ≤ 105% of the collected weight |
| Recovery | `processed_kg` ≤ received weight |

### 6.9 Photo (evidence) upload

The same code works locally and on AWS. The browser uploads directly to storage.

```ts
// 1. Ask the API for a signed upload link
const grant = await api.post(`/v1/collections/${id}/evidence`, { stage: "pickup", content_type: file.type });

// 2. Upload the file (no Authorization header; `file` must be the last field)
const form = new FormData();
Object.entries(grant.fields).forEach(([k, v]) => form.append(k, v as string));
form.append("file", file);
await fetch(grant.url, { method: "POST", body: form });

// 3. Reference the evidence in the status step
await api.post(`/v1/collections/${id}/collect`, { collected_kg: 48.5, evidence_ids: [grant.evidence_id] });
```

| Stage | Uploaded by | Collection must be | Required for |
|---|---|---|---|
| `pickup` | Assigned collector | `scheduled` | `collect` |
| `intake` | Partner's recycler | `collected` | `deliver` |
| `processing` | Partner's recycler | `delivered` | Optional on `recovery` |

Limits:
- **File types:** JPEG, PNG, WebP or PDF.
- **Size:** up to 10 MB.
- **Upload link:** expires after 5 minutes.
- **View links** in responses (`evidence[].view_url`, `evidence_url`): expire after 15 minutes.

---

## 7. Status lifecycles

### 7.1 Collection

```
pending_assignment ──claim / assign / auto-assign──► scheduled
scheduled ──collect (pickup photo)──► collected
collected ──deliver (intake photo)──► delivered
delivered ──recovery record──► processed
pending_assignment | scheduled ──cancel (admin)──► cancelled
```

| Status | Meaning |
|---|---|
| `pending_assignment` | Planned by optimizer; no collector yet |
| `scheduled` | Collector assigned (pickup time optional) |
| `collected` | Picked up from the venue |
| `delivered` | Recycler confirmed intake |
| `processed` | Recovery record created |
| `cancelled` | Cancelled before pickup; kg returned to batch and partner |

### 7.2 Batch

| Status | Meaning |
|---|---|
| `declared` | Declared, not yet planned |
| `partially_allocated` | Some kg planned, rest still open |
| `allocated` | All kg planned into collections |
| `collected` | All its collections picked up (or further) |
| `processed` | All its collections processed |
| `expired` | Deadline passed before it was planned |
| `cancelled` | Cancelled by organizer |

### 7.3 Recovery record

| `verified` | Meaning |
|---|---|
| `false` | Recorded by the recycler, waiting for admin |
| `true` | Verified by admin |

---

## 8. Database structure (DynamoDB)

Table names on AWS are `bloomloop-<stage>-<table>` (e.g. `bloomloop-dev-events`). The local in-memory store uses the same structure.

Every item also has `version` (blocks conflicting writes), `created_at` and `updated_at`.

The source of truth is `backend/api/app/db/base.py`, and `infra/template.yaml` must match it.

### 8.1 Tables and indexes

| Table | Partition key | Indexes (partition key / sort key) |
|---|---|---|
| `users` | `user_id` | — |
| `events` | `event_id` | `by_owner` (owner_id / date) |
| `batches` | `batch_id` | `by_event` (event_id / created_at), `by_status` (status / available_until) |
| `partners` | `partner_id` | `by_owner` (owner_id / created_at) |
| `collectors` | `collector_id` | `by_owner` (owner_id / created_at) |
| `collections` | `collection_id` | `by_batch` (batch_id / created_at), `by_event` (event_id / created_at), `by_partner` (partner_id / window_start), `by_collector` (collector_id / window_start), `by_status` (status / window_start) |
| `recovery_records` | `recovery_id` | `by_collection` (collection_id / created_at), `by_partner` (partner_id / created_at) |
| `allocation_runs` | `run_id` | `by_kind` (kind / created_at) |

### 8.2 Fields

**users**

| Field | Type | Notes |
|---|---|---|
| `user_id` | string | Cognito `sub` on AWS; dev id locally |
| `email` | string | |
| `role` | string | organizer, decorator, recycler, collector, admin |
| `display_name` | string | |
| `org_name` | string | Optional |
| `phone` | string | Optional |

**events**

| Field | Type | Notes |
|---|---|---|
| `event_id` | string | `evt_...` |
| `owner_id` | string | Organizer or decorator |
| `name`, `venue`, `address` | string | `address` optional |
| `location` | map | `{lat, lon}` |
| `date` | string | `YYYY-MM-DD` |
| `end_time` | string | Optional, UTC |
| `guest_count` | number | |
| `decor` | map | `{level, items}` |
| `forecast` | map | `{estimated_waste_kg, range_kg, method, breakdown}` |
| `estimated_waste_kg` | number | From forecast |
| `actual_waste_kg` | number | Sum of non-cancelled batches |
| `status` | string | `planned` or `waste_declared` |

**batches** (flower batches)

| Field | Type | Notes |
|---|---|---|
| `batch_id` | string | `bat_...` |
| `event_id`, `owner_id` | string | |
| `flower_types` | list | Normalised values from `/v1/reference` |
| `condition` | string | fresh, wilting, dried, damaged |
| `quantity_kg` | number | Declared quantity |
| `remaining_kg` | number | Not yet planned into collections |
| `available_from`, `available_until` | string | UTC; pickup window |
| `notes` | string | Optional |
| `status` | string | See 7.2 |
| `last_unallocated_reason` | string | Last optimizer reason, if any |

**partners** (recovery partners / processors)

| Field | Type | Notes |
|---|---|---|
| `partner_id` | string | `par_...` |
| `owner_id` | string | Recycler user |
| `name`, `address`, `contact_phone` | string | Phone hidden from non-owners |
| `partner_type` | string | reuse, upcycle, compost, biogas |
| `service_area` | map | `{label, location {lat, lon}, radius_km}` |
| `accepted_flowers` | list | Empty = all flower types |
| `accepted_conditions` | list | Subset of the four conditions |
| `capacity_kg` | number | Daily intake capacity |
| `available_capacity_kg` | number | Capacity left for the next allocation |
| `processing_cost_per_kg` | number | INR |
| `is_available` | boolean | |
| `is_verified` | boolean | Set by admin; only verified partners get allocations |
| `verified_by`, `verified_at`, `verification_note` | string | Admin review (hidden from non-owners) |

**collectors** (collection partners)

| Field | Type | Notes |
|---|---|---|
| `collector_id` | string | `cop_...` |
| `owner_id` | string | Collector user |
| `name`, `phone` | string | |
| `base_location` | map | `{lat, lon}` |
| `service_radius_km` | number | |
| `vehicle_capacity_kg` | number | |
| `is_available` | boolean | |
| `is_verified` | boolean | Set by admin; only verified collectors are assigned or can claim |
| `verified_by`, `verified_at`, `verification_note` | string | Admin review |
| `active_collections` | number | Used for least-busy assignment |

**collections** (pickups)

| Field | Type | Notes |
|---|---|---|
| `collection_id` | string | `col_...` |
| `run_id`, `batch_id`, `event_id`, `partner_id` | string | |
| `collector_id` | string | Optional until assigned |
| `organizer_id`, `partner_owner_id`, `collector_owner_id` | string | Used for access checks |
| `status` | string | See 7.1 |
| `quantity_kg` | number | Planned quantity |
| `window_start`, `window_end` | string | UTC pickup window |
| `pickup_time` | string | Optional, set by collector |
| `pickup_location`, `dropoff_location` | map | `{label, lat, lon}` |
| `distance_km` | number | Estimated road distance |
| `estimated_transport_cost`, `estimated_processing_cost` | number | INR |
| `collected_kg`, `received_kg` | number | Actual weights |
| `evidence` | list | `{evidence_id, stage, key, content_type, uploaded_by, created_at, confirmed}` |
| `history` | list | `{status, at, by, note}` |
| `recovery_id` | string | Set when processed |

**recovery_records**

| Field | Type | Notes |
|---|---|---|
| `recovery_id` | string | `rec_...` |
| `collection_id`, `batch_id`, `event_id`, `partner_id` | string | |
| `organizer_id`, `partner_owner_id` | string | Access checks |
| `processed_kg` | number | |
| `output_type` | string | See 8.3 |
| `output_quantity_kg` | number | Optional |
| `evidence_ids` | list | Processing photos |
| `notes` | string | Optional |
| `verified` | boolean | |
| `verified_by`, `verified_at`, `verification_note` | string | Set by admin |
| `created_by` | string | |

**allocation_runs**

| Field | Type | Notes |
|---|---|---|
| `run_id` | string | `run_...` |
| `kind` | string | Always `run` (for the history index) |
| `mode` | string | preview or commit |
| `triggered_by` | string | User id or `system:scheduler` |
| `solver_status` | string | optimal, partial, empty |
| `input_summary` | map | Counts and skipped items |
| `allocations`, `unallocated` | list | See 6.6 |
| `report` | map | Output of the engine's `build_report()` |
| `collection_ids`, `conflicts` | list | Commit only |

### 8.3 Vocabularies

| Name | Values |
|---|---|
| Flower types | rose, marigold, jasmine, tuberose, chrysanthemum, lily, carnation, orchid, gerbera, lotus, gladiolus, hydrangea, lavender, gypsophila, foliage, other |
| Conditions | fresh, wilting, dried, damaged |
| Partner types | reuse, upcycle, compost, biogas |
| Output types | reused_decor, compost, vermicompost, biogas, natural_dye, incense, potpourri, handmade_paper, essential_oil, other |
| Evidence stages | pickup, intake, processing |
| Decor levels | light, medium, heavy |

---

## 9. Optimization engine integration (Member 1)

The backend calls the `optimization` package in-process. `backend/api/app/services/engine.py` is the only file that imports it.

### 9.1 Backend → engine

| Engine input | Backend source |
|---|---|
| `WasteBatch.id` | `batch_id` |
| `.flower_types` | `flower_types` |
| `.quantity_kg` | `remaining_kg` (not the original quantity) |
| `.condition` | `condition` |
| `.available_from` / `.available_until` | Batch window (UTC) |
| `.source_location` | Event `venue` |
| `RecoveryFacility.id` / `.name` | `partner_id` / `name` |
| `.accepted_flower_types` | `accepted_flowers` |
| `.accepted_conditions` | `accepted_conditions` |
| `.capacity_kg` | `available_capacity_kg` (partners with 0 are left out) |
| `.processing_cost_per_kg` | `processing_cost_per_kg` |
| `.location` | `service_area.label` |
| `.is_available` | `is_available` |
| `TransportCost.cost_per_kg` | road km × `TRANSPORT_RATE_PER_KG_KM` (0.04) |
| `planning_horizon_end` | Now (UTC) |

Transport cost details:
- Road km = straight-line distance × `ROAD_FACTOR` (1.3).
- A pair is sent only when the distance is within the partner's `service_area.radius_km` and `MAX_PICKUP_RADIUS_KM` (60).

Only batches in status `declared` or `partially_allocated` with `remaining_kg > 0` are sent.

### 9.2 Engine → backend

| Engine output | What the backend does |
|---|---|
| `AllocationResult.allocations[]` | Preview: returned. Commit: one collection per edge |
| `unallocated_batches[]` | Returned with `reason_text`; reason stored on the batch |
| `solver_status` | Stored on the run |
| `build_report()` | Stored as `report` on the run |
| `simulate()` | Returned by `POST /v1/simulations` |

### 9.3 Please keep stable

- The function signatures of `solve()`, `simulate()` and `build_report()`.
- The model field names in 9.1.
- The `reason` values and `REASON_LABELS`.
- The four condition values.

If any of these change, tell Member 3; only `engine.py` needs updating.

---

## 10. Configuration (environment variables)

No credentials go in the repo. On AWS, the Lambda gets access through its IAM role, and deploys use each developer's own AWS profile.

| Variable | Local default | AWS value | Purpose |
|---|---|---|---|
| `STAGE` | `local` | `dev` | Environment name |
| `AUTH_MODE` | `dev` | `cognito` | Token type |
| `DEV_JWT_SECRET` | random per start | not used | Dev token signing (set in `.env` to keep tokens across restarts) |
| `STORAGE_BACKEND` | `memory` | `dynamodb` | Database |
| `TABLE_PREFIX` | `bloomloop-local` | `bloomloop-dev` | Table names |
| `DYNAMODB_ENDPOINT_URL` | empty | empty | Set for DynamoDB Local |
| `EVIDENCE_BACKEND` | `local` | `s3` | Photo storage |
| `EVIDENCE_BUCKET` | empty | stack output | S3 bucket |
| `NOTIFY_BACKEND` | `log` | `sns` | Notifications |
| `CORS_ORIGINS` | `http://localhost:3000` | empty (API Gateway handles CORS) | Allowed browser origins |
| `SEED_ON_STARTUP` | `false` | `false` | Load demo data (local memory only) |
| `AUTO_ALLOCATE` | `false` | `false` | Scheduler commits allocation runs |
| `ROAD_FACTOR` | `1.3` | `1.3` | Distance multiplier |
| `TRANSPORT_RATE_PER_KG_KM` | `0.04` | `0.04` | Transport cost (INR) |
| `MAX_PICKUP_RADIUS_KM` | `60` | `60` | Hard distance limit |
| `CO2E_FACTORS_JSON` | empty | empty | kg CO2e avoided per kg, by partner type (pending Member 4) |

Values pending from Member 4:
- Forecast coefficients (`backend/api/app/services/forecast.py`).
- CO2e factors.

---

## 11. AWS deployment (to be filled in after first deploy)

| Item | Value |
|---|---|
| Region | `ap-south-1` |
| API URL | _pending_ |
| Cognito User Pool ID | _pending_ |
| Cognito App Client ID | _pending_ |
| Evidence bucket | _pending_ |
| CloudWatch dashboard | _pending_ |

Deploy steps and security notes are in `infra/README.md`.
