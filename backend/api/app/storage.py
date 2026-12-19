"""Evidence file storage. S3 presigned POST on AWS; signed local form upload in dev.

The browser uploads directly to storage; the API only issues short-lived,
single-key, size- and content-type-restricted upload grants.
"""
from __future__ import annotations

import logging
import re
import time
from functools import lru_cache
from pathlib import Path
from typing import Protocol
from urllib.parse import urlencode

from app.auth.tokens import hmac_sign, hmac_verify
from app.config import get_settings

log = logging.getLogger(__name__)
KEY_RE = re.compile(r"^evidence/col_[a-z0-9]+/(pickup|intake|processing)/evd_[a-z0-9]+\.(jpg|png|webp|pdf)$")


class EvidenceStore(Protocol):
    def presign_upload(self, key: str, content_type: str) -> tuple[str, dict[str, str]]: ...
    def exists(self, key: str) -> bool: ...
    def read_head(self, key: str, n: int = 16) -> bytes: ...
    def view_url(self, key: str) -> str: ...


def content_matches(content_type: str, head: bytes) -> bool:
    """Magic-byte check so a file declared as an image/PDF really is one."""
    if content_type == "image/jpeg":
        return head[:3] == b"\xff\xd8\xff"
    if content_type == "image/png":
        return head[:8] == b"\x89PNG\r\n\x1a\n"
    if content_type == "image/webp":
        return head[:4] == b"RIFF" and head[8:12] == b"WEBP"
    if content_type == "application/pdf":
        return head[:5] == b"%PDF-"
    return False


class S3Store:
    def __init__(self, bucket: str, region: str) -> None:
        import boto3
        from botocore.config import Config

        self.bucket = bucket
        # Regional virtual-hosted endpoint avoids redirects (which break browser CORS).
        self.client = boto3.client(
            "s3",
            region_name=region,
            endpoint_url=f"https://s3.{region}.amazonaws.com",
            config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
        )

    def presign_upload(self, key: str, content_type: str) -> tuple[str, dict[str, str]]:
        s = get_settings()
        post = self.client.generate_presigned_post(
            Bucket=self.bucket,
            Key=key,
            Fields={"Content-Type": content_type},
            Conditions=[{"Content-Type": content_type}, ["content-length-range", 1, s.evidence_max_bytes]],
            ExpiresIn=s.upload_url_ttl_seconds,
        )
        return post["url"], post["fields"]

    def exists(self, key: str) -> bool:
        from botocore.exceptions import ClientError

        try:
            self.client.head_object(Bucket=self.bucket, Key=key)
            return True
        except ClientError as exc:
            code = exc.response["Error"]["Code"]
            if code in ("404", "NoSuchKey", "NotFound"):
                return False
            if code in ("403", "AccessDenied", "Forbidden"):
                # Without s3:ListBucket, S3 reports a missing object as 403. Treat it as
                # "not uploaded" (clean 422 for the client) but log it: it can also mean
                # the IAM policy is wrong.
                log.warning("head_object returned 403; treating as missing", extra={"fields": {"key": key}})
                return False
            raise

    def read_head(self, key: str, n: int = 16) -> bytes:
        resp = self.client.get_object(Bucket=self.bucket, Key=key, Range=f"bytes=0-{n - 1}")
        return resp["Body"].read(n)

    def view_url(self, key: str) -> str:
        return self.client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self.bucket, "Key": key},
            ExpiresIn=get_settings().view_url_ttl_seconds,
        )


class LocalStore:
    """Mimics presigned POST: the form must carry the signed key/content type/expiry."""

    def __init__(self, root: Path, base_url: str) -> None:
        self.root = root.resolve()
        self.base_url = base_url.rstrip("/")

    @staticmethod
    def _message(key: str, content_type: str, expires: str) -> str:
        return f"{key}|{content_type}|{expires}"

    def presign_upload(self, key: str, content_type: str) -> tuple[str, dict[str, str]]:
        expires = str(int(time.time()) + get_settings().upload_url_ttl_seconds)
        fields = {
            "key": key,
            "Content-Type": content_type,
            "expires": expires,
            "signature": hmac_sign(self._message(key, content_type, expires)),
        }
        return f"{self.base_url}/v1/_local-uploads", fields

    def verify_upload(self, key: str, content_type: str, expires: str, signature: str) -> bool:
        return (
            bool(KEY_RE.match(key))
            and expires.isdigit()
            and int(expires) >= time.time()
            and hmac_verify(self._message(key, content_type, expires), signature)
        )

    def path_for(self, key: str) -> Path:
        if not KEY_RE.match(key):
            raise ValueError("invalid key")
        path = (self.root / key).resolve()
        if self.root not in path.parents:
            raise ValueError("invalid key")
        return path

    def exists(self, key: str) -> bool:
        return self.path_for(key).is_file()

    def read_head(self, key: str, n: int = 16) -> bytes:
        with self.path_for(key).open("rb") as fh:
            return fh.read(n)

    def view_url(self, key: str) -> str:
        expires = str(int(time.time()) + get_settings().view_url_ttl_seconds)
        sig = hmac_sign(f"view|{key}|{expires}")
        return f"{self.base_url}/v1/_local-uploads/{key}?" + urlencode({"expires": expires, "signature": sig})

    def verify_view(self, key: str, expires: str, signature: str) -> bool:
        return (
            expires.isdigit() and int(expires) >= time.time() and hmac_verify(f"view|{key}|{expires}", signature)
        )


@lru_cache
def get_store() -> EvidenceStore:
    s = get_settings()
    if s.evidence_backend == "s3":
        return S3Store(s.evidence_bucket, s.aws_region)  # type: ignore[arg-type]
    return LocalStore(s.local_upload_dir, s.public_base_url)
