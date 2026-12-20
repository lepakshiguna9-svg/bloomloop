# BloomLoop infrastructure (`infra/`)

AWS SAM stack: API Gateway HTTP API (Cognito JWT authorizer) → Lambda (Python 3.12, FastAPI + optimization engine), 8 DynamoDB tables, a private S3 evidence bucket, Cognito user pool, EventBridge Scheduler, SNS topics, and CloudWatch alarms and dashboard. Region: `ap-south-1`.

## Prerequisites

- AWS CLI v2 and AWS SAM CLI, signed in with your own profile or SSO (`aws configure sso`). No credentials go in this repo.
- The backend venv from `backend/api/README.md`. Its Python is used to fetch Linux wheels.
- No Docker. `build.ps1` downloads `manylinux` wheels directly.

## Deploy

```powershell
cd infra
./build.ps1                                  # assembles infra/.build (app + optimization + deps)
sam validate --lint
sam deploy --profile <your-profile> `
  --parameter-overrides Stage=dev FrontendOrigin=http://localhost:3000,https://<amplify-domain> AlarmEmail=<team-email>
```

Confirm the SNS subscription emails. The stack outputs the following values. Share them with Member 2:

- `ApiUrl`
- `UserPoolId`
- `UserPoolClientId`
- `Region`

## First admin

1. Sign up through the frontend (or `aws cognito-idp sign-up`).
2. Onboard with `POST /v1/me`.
3. Copy your `sub` from `GET /v1/me` and run this from `backend/api`:

```powershell
$env:STAGE="dev"; $env:AUTH_MODE="cognito"; $env:STORAGE_BACKEND="dynamodb"; $env:TABLE_PREFIX="bloomloop-dev"
$env:EVIDENCE_BACKEND="s3"; $env:EVIDENCE_BUCKET="<EvidenceBucketName output>"; $env:AWS_PROFILE="<your-profile>"
.\.venv\Scripts\python -m scripts.make_admin <sub>
```

## Security notes

- Every route requires a valid Cognito JWT except `/health`, `/v1/reference`, `/docs` and `/openapi.json`. API Gateway validates tokens before the Lambda runs.
- The app reads roles from DynamoDB and checks ownership on every request. Requests for another user's resources return 404.
- The Lambda role is least-privilege. It gets item read/write on this stack's 8 tables and their indexes (no delete, no table admin), `PutObject`/`GetObject` on `evidence/*` in the evidence bucket, and publish rights on the notifications topic.
- `Stage` only accepts `dev`, `demo` or `prod`, so the app's local/test modes (dev tokens, local uploads) can't be deployed.
- Cognito passwords need at least 10 characters with upper case, lower case, a number and a symbol. Authenticator-app MFA is available (optional).
- New recovery partners and collectors stay unverified until an admin approves them (`POST /v1/partners/{id}/verify`, `POST /v1/collectors/{id}/verify`).
- Evidence files are checked by their magic bytes before a pickup or intake step accepts them.
- Optional `MaxConcurrency` caps the Lambda's reserved concurrency. Leave it at 0 on new accounts with a 10-execution limit. AWS WAF can't be attached to HTTP APIs; throttling (50 rps, burst 100) is the abuse control.
- The evidence bucket blocks all public access, encrypts objects with SSE-S3, and denies non-TLS requests. Its CORS rules only allow the frontend origins. Objects expire after 180 days. Uploads only work through 5-minute presigned POSTs, each limited to one key, one content type, and 10 MB.
- Tables keep point-in-time recovery on and are retained if the stack is deleted.
- The app refuses to start with `AUTH_MODE=dev` or local evidence storage outside `STAGE=local|test`.

## Monitoring

- **Logs:** JSON lines with `request_id`, path, status and latency, kept for 14 days. X-Ray tracing is on.
- **API access logs:** `/aws/apigateway/bloomloop-<stage>-access`, kept for 14 days. These also cover requests rejected before the Lambda runs (401 from the authorizer, 429 throttling).
- **Alarms** go to the `AlarmEmail` address:
  - Lambda errors
  - Lambda throttles
  - p95 duration above 5 s
  - API 5xx count of 5 or more in 5 minutes
- **Dashboard:** `DashboardUrl` output.

## Scheduler

EventBridge Scheduler invokes the same Lambda every 30 minutes (`ScheduleExpression`). Each run expires stale batches. With `AutoAllocate=true`, it also commits an allocation run.

## Tear down

`sam delete --profile <p>`. DynamoDB tables and the evidence bucket are **retained** by design. Delete them manually if you really want the data gone.
