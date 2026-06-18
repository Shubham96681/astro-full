"""JWT helpers and public user shaping — never expose MOBILE in API payloads."""
from __future__ import annotations

import jwt
from fastapi import Header, HTTPException

from app.core.config import settings
from app.utils.phone import normalize_indian_mobile


def user_id_from_authorization(authorization: str | None) -> str | None:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization[7:].strip()
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return None
    sub = payload.get("sub")
    return str(sub) if sub else None


def require_user_id(authorization: str | None) -> str:
    user_id = user_id_from_authorization(authorization)
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    return user_id


def has_mobile_on_file(user: dict) -> bool:
    raw = str(user.get("MOBILE") or "")
    return len(normalize_indian_mobile(raw)) == 10


def public_user_dict(user: dict | None) -> dict:
    if not user:
        return {}
    return {
        "UserId": user.get("UserId"),
        "Name": user.get("Name"),
        "email": user.get("email") or "",
        "has_mobile": has_mobile_on_file(user),
    }
