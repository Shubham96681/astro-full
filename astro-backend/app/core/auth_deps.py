"""Route guards — admin key and legacy API toggles."""
from __future__ import annotations

from fastapi import Header, HTTPException

from app.core.config import legacy_user_api_enabled as _legacy_enabled
from app.core.config import settings


def require_legacy_user_api() -> None:
    if not _legacy_enabled():
        raise HTTPException(
            status_code=410,
            detail="Legacy user API is disabled. Use /api/v1/auth endpoints.",
        )


def require_admin_api_key(x_admin_key: str | None = Header(None, alias="X-Admin-Key")) -> None:
    expected = (settings.ADMIN_API_KEY or "").strip()
    if not expected:
        raise HTTPException(status_code=503, detail="Admin API key is not configured")
    if not x_admin_key or x_admin_key.strip() != expected:
        raise HTTPException(status_code=401, detail="Admin authentication required")
