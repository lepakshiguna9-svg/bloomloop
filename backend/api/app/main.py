"""FastAPI application factory. Run locally: uvicorn app.main:app --reload --port 8080"""
from __future__ import annotations

import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import LOCAL_STAGES, get_settings
from app.core.errors import AppError
from app.core.logging import configure_logging, request_id_var
from app.routers import allocation, collections, dev, events, partners, system, users

log = logging.getLogger("bloomloop.api")


def _error(status: int, code: str, message: str, details=None) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"error": {"code": code, "message": message, "details": details}, "request_id": request_id_var.get()},
    )


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level)
    local = settings.stage in LOCAL_STAGES

    app = FastAPI(
        title="BloomLoop API",
        version="0.1.0",
        description="Wedding floral waste recovery & coordination network.",
        docs_url="/docs",
        openapi_url="/openapi.json",
    )

    if settings.cors_origin_list:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origin_list,
            allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
            allow_headers=["Authorization", "Content-Type"],
            max_age=600,
        )

    @app.middleware("http")
    async def request_context(request: Request, call_next):
        aws_event = request.scope.get("aws.event") or {}
        rid = (aws_event.get("requestContext") or {}).get("requestId") or uuid.uuid4().hex
        token = request_id_var.set(rid)
        start = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            response.headers["X-Request-Id"] = rid
            return response
        finally:
            log.info(
                "request",
                extra={"fields": {
                    "method": request.method,
                    "path": request.url.path,
                    "status": status,
                    "latency_ms": round((time.perf_counter() - start) * 1000, 1),
                }},
            )
            request_id_var.reset(token)

    @app.exception_handler(AppError)
    async def app_error(_: Request, exc: AppError):
        return _error(exc.status, exc.code, exc.message, exc.details)

    @app.exception_handler(RequestValidationError)
    async def validation_error(_: Request, exc: RequestValidationError):
        details = [
            {"loc": list(e.get("loc", [])), "msg": e.get("msg"), "type": e.get("type")} for e in exc.errors()
        ]
        return _error(422, "validation_error", "Request validation failed", details)

    @app.exception_handler(StarletteHTTPException)
    async def http_error(_: Request, exc: StarletteHTTPException):
        code = {404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return _error(exc.status_code, code, str(exc.detail))

    @app.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception):
        log.exception("unhandled error")
        return _error(500, "internal_error", "Something went wrong; quote the request_id when reporting")

    app.include_router(system.router)
    app.include_router(users.router)
    app.include_router(events.router)
    app.include_router(partners.router)
    app.include_router(allocation.router)
    app.include_router(collections.router)
    if local:
        app.include_router(dev.router)

    if settings.seed_on_startup and local and settings.storage_backend == "memory":
        from scripts.seed import seed

        seed()

    return app


app = create_app()
