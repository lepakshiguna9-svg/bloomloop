"""Application settings. Every value comes from environment variables (or a local .env)."""
from __future__ import annotations

import json
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LOCAL_STAGES = ("local", "test")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    stage: str = "local"
    log_level: str = "INFO"

    # --- Auth ---
    auth_mode: Literal["dev", "cognito"] = "dev"
    dev_jwt_secret: SecretStr | None = None
    dev_token_ttl_minutes: int = 720

    # --- Storage ---
    storage_backend: Literal["memory", "dynamodb"] = "memory"
    table_prefix: str = "bloomloop-local"
    dynamodb_endpoint_url: str | None = None
    aws_region: str = "ap-south-1"
    seed_on_startup: bool = False

    # --- Evidence uploads ---
    evidence_backend: Literal["local", "s3"] = "local"
    evidence_bucket: str | None = None
    local_upload_dir: Path = Path(".local-uploads")
    public_base_url: str = "http://localhost:8080"
    evidence_max_bytes: int = 10 * 1024 * 1024
    upload_url_ttl_seconds: int = 300
    view_url_ttl_seconds: int = 900

    # --- Notifications ---
    notify_backend: Literal["log", "sns"] = "log"
    notify_topic_arn: str | None = None

    # --- HTTP ---
    # Comma-separated. Leave empty on AWS: API Gateway handles CORS there.
    cors_origins: str = "http://localhost:3000"

    # --- Optimization engine (Member 1) ---
    engine_path: str | None = None
    road_factor: float = 1.3
    transport_rate_per_kg_km: float = 0.04
    max_pickup_radius_km: float = 60.0

    # --- Scheduler (EventBridge) ---
    auto_allocate: bool = False

    # --- Impact ---
    # JSON map partner_type -> kg CO2e avoided per kg processed. Empty = not reported.
    co2e_factors_json: str = ""

    @model_validator(mode="after")
    def _check_consistency(self) -> "Settings":
        if self.auth_mode == "dev" and self.stage not in LOCAL_STAGES:
            raise ValueError("AUTH_MODE=dev is only allowed when STAGE is 'local' or 'test'")
        if self.evidence_backend == "local" and self.stage not in LOCAL_STAGES:
            raise ValueError("EVIDENCE_BACKEND=local is only allowed when STAGE is 'local' or 'test'")
        if self.evidence_backend == "s3" and not self.evidence_bucket:
            raise ValueError("EVIDENCE_BUCKET is required when EVIDENCE_BACKEND=s3")
        if self.notify_backend == "sns" and not self.notify_topic_arn:
            raise ValueError("NOTIFY_TOPIC_ARN is required when NOTIFY_BACKEND=sns")
        if self.co2e_factors_json:
            parsed = json.loads(self.co2e_factors_json)
            if not isinstance(parsed, dict) or not all(
                isinstance(v, (int, float)) and v >= 0 for v in parsed.values()
            ):
                raise ValueError("CO2E_FACTORS_JSON must be a JSON object of non-negative numbers")
        if self.dev_jwt_secret is None and self.stage in LOCAL_STAGES:
            # Local convenience: random per-process secret (tokens reset on restart).
            self.dev_jwt_secret = SecretStr(secrets.token_urlsafe(32))
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def co2e_factors(self) -> dict[str, float]:
        return json.loads(self.co2e_factors_json) if self.co2e_factors_json else {}

    def signing_key(self) -> bytes:
        assert self.dev_jwt_secret is not None
        return self.dev_jwt_secret.get_secret_value().encode()


@lru_cache
def get_settings() -> Settings:
    return Settings()
