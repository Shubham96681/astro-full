"""Auth routes — /api/v1/auth"""
import logging

from fastapi import APIRouter, Header, HTTPException

from app.modules.auth.auth_schemas import (
    AuthResponse,
    GoogleAuthRequest,
    PhoneLookupRequest,
    SendOtpRequest,
    VerifyOtpRequest,
)
from app.modules.auth import auth_service
from app.modules.auth.jwt_utils import has_mobile_on_file, public_user_dict, user_id_from_authorization

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])


@router.get("/me")
async def get_me(authorization: str = Header(None)):
    """Return the current user from the JWT — phone is never included."""
    user_id = user_id_from_authorization(authorization)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    from app.modules.users import user_model
    user = user_model.find_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "id": user["UserId"],
        "email": user.get("email") or "",
        "name": user.get("Name") or user.get("email") or "",
        "role": "customer",
        "has_mobile": has_mobile_on_file(user),
    }


@router.post("/user-by-phone")
async def user_by_phone(body: PhoneLookupRequest):
    """Check if a USER exists by mobile — POST body only (never in URL)."""
    user = auth_service.find_user_by_phone(body.phone)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"user_id": user["UserId"], "name": user.get("Name") or ""}


@router.post("/guest-user", status_code=201)
async def create_guest_user(body: PhoneLookupRequest):
    """Find or create USER by phone — response never includes the phone number."""
    try:
        user = auth_service.find_or_create_guest_user(body.phone)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("guest-user failed: %s", exc)
        detail = str(exc)
        if "MySQL" in detail or "connect" in detail.lower():
            detail = "Database unavailable — check MYSQL_* / DB_* in .env"
        raise HTTPException(status_code=503, detail=detail) from exc
    return {"user_id": user["UserId"], "name": user.get("Name") or ""}


@router.post("/logout", status_code=200)
async def logout():
    """Stateless JWT logout — token invalidation is client-side only."""
    return {"status": "success", "message": "Logged out"}


@router.post("/mobile")
async def save_mobile(body: PhoneLookupRequest, authorization: str = Header(None)):
    """Save mobile on the signed-in account (never returned in responses)."""
    user_id = user_id_from_authorization(authorization)
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    from app.modules.users import user_model

    mobile = auth_service.normalize_mobile(body.phone)
    if len(mobile) != 10 or not mobile.isdigit():
        raise HTTPException(status_code=400, detail="Provide a valid 10-digit mobile number")

    user = user_model.find_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if has_mobile_on_file(user):
        return {"saved": True, "has_mobile": True}

    existing = auth_service.find_user_by_phone(mobile)
    if existing and str(existing.get("UserId")) != str(user_id):
        raise HTTPException(
            status_code=400,
            detail="This mobile number is linked to another account",
        )

    user_model.update_mobile(user_id, mobile)
    return {"saved": True, "has_mobile": True}


@router.post("/send-otp", status_code=200)
async def send_otp(body: SendOtpRequest):
    """Generate a 4-digit OTP and send it to the user's WhatsApp number."""
    mobile = body.mobile.strip().lstrip("+").lstrip("91")
    if len(mobile) != 10 or not mobile.isdigit():
        raise HTTPException(status_code=400, detail="Provide a valid 10-digit mobile number")
    try:
        await auth_service.send_otp(mobile)
        return {"status": "success", "message": "OTP sent to your WhatsApp number"}
    except RuntimeError as exc:
        logger.error("send_otp upstream failed: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception as exc:
        logger.error("send_otp failed: %s", exc)
        raise HTTPException(status_code=500, detail="Failed to send OTP")


@router.post("/verify-otp", response_model=AuthResponse)
async def verify_otp(body: VerifyOtpRequest):
    """Verify OTP and return a JWT access token."""
    mobile = body.mobile.strip().lstrip("+").lstrip("91")
    try:
        token = auth_service.verify_otp(mobile, body.otp.strip())
        from app.modules.users import user_model
        user = user_model.find_by_mobile(mobile)
        return AuthResponse(access_token=token, user=public_user_dict(user[0] if user else None))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("verify_otp failed: %s", exc)
        raise HTTPException(status_code=500, detail="OTP verification failed")


@router.post("/google", response_model=AuthResponse)
async def google_login(body: GoogleAuthRequest):
    """Verify Firebase ID token from Google sign-in and return a JWT."""
    try:
        token = auth_service.verify_google_token(body.id_token)
        import jwt as pyjwt
        from app.core.config import settings
        payload = pyjwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])
        from app.modules.users import user_model
        user = user_model.find_by_id(payload["sub"])
        return AuthResponse(access_token=token, user=public_user_dict(user))
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    except Exception as exc:
        logger.error("google_login failed: %s", exc)
        detail = str(exc)
        if "MySQL" in detail or "connect" in detail.lower():
            detail = "Database unavailable — configure MYSQL_* / DB_* in .env"
        raise HTTPException(status_code=500, detail=detail)
