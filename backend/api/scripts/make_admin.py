"""Grant the admin role to an existing user. Run by an operator with AWS credentials.

Usage (from backend/api):
  $env:STORAGE_BACKEND="dynamodb"; $env:TABLE_PREFIX="bloomloop-dev"; $env:AUTH_MODE="cognito"
  $env:STAGE="dev"; $env:EVIDENCE_BACKEND="s3"; $env:EVIDENCE_BUCKET="<bucket>"
  python -m scripts.make_admin <cognito-sub>
"""
from __future__ import annotations

import sys

from app.services.users import set_role

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: python -m scripts.make_admin <user_id>")
    user = set_role(sys.argv[1], "admin")
    print(f"{user['user_id']} is now {user['role']}")
