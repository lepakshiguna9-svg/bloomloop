"""Local-development-only routes. Mounted only when STAGE is local/test."""
from __future__ import annotations

from fastapi import APIRouter, File, Form, Query, UploadFile
from fastapi.responses import FileResponse

from app.auth.tokens import issue_dev_token
from app.config import get_settings
from app.core.errors import Forbidden, NotFound, Unprocessable
from app.schemas.users import DevTokenOut, DevTokenRequest
from app.services import users as user_svc
from app.storage import LocalStore, get_store

router = APIRouter(tags=["dev (local only)"])


@router.post("/v1/dev/token", response_model=DevTokenOut)
def dev_token(body: DevTokenRequest) -> dict:
    """Create/update a local user with the given role and return a bearer token."""
    if get_settings().auth_mode != "dev":
        raise NotFound("Not found")
    user = user_svc.dev_upsert(body.user_id, body.role, body.display_name, body.email)
    token, ttl = issue_dev_token(user["user_id"], user["email"])
    return {"access_token": token, "expires_in": ttl, "user": user}


def _local_store() -> LocalStore:
    store = get_store()
    if not isinstance(store, LocalStore):
        raise NotFound("Not found")
    return store


@router.post("/v1/_local-uploads", status_code=204)
async def local_upload(
    key: str = Form(...),
    content_type: str = Form(..., alias="Content-Type"),
    expires: str = Form(...),
    signature: str = Form(...),
    file: UploadFile = File(...),
) -> None:
    """Stand-in for an S3 presigned POST target."""
    store = _local_store()
    if not store.verify_upload(key, content_type, expires, signature):
        raise Forbidden("Upload signature invalid or expired")
    max_bytes = get_settings().evidence_max_bytes
    data = await file.read(max_bytes + 1)
    if not data or len(data) > max_bytes:
        raise Unprocessable(f"File must be between 1 byte and {max_bytes} bytes")
    path = store.path_for(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


@router.get("/v1/_local-uploads/{key:path}")
def local_view(key: str, expires: str = Query(...), signature: str = Query(...)) -> FileResponse:
    store = _local_store()
    if not store.verify_view(key, expires, signature):
        raise Forbidden("View link invalid or expired")
    try:
        path = store.path_for(key)
    except ValueError as exc:
        raise NotFound("Not found") from exc
    if not path.is_file():
        raise NotFound("Not found")
    return FileResponse(path)
