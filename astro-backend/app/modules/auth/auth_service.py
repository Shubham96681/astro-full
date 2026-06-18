"""Auth business logic — OTP via WhatsApp and Google via Firebase."""
import logging
import random
import time
from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings
from app.modules.auth import otp_model
from app.modules.users import user_model
from app.utils.phone import normalize_indian_mobile

logger = logging.getLogger(__name__)

_OTP_EXPIRY_MINUTES = 10
_OTP_MAX_ATTEMPTS = 5


def _generate_otp() -> str:
    return str(random.randint(1000, 9999))


def _generate_user_id() -> str:
    unique = int(time.time() * 1000) + random.randint(0, 999)
    return f"ASTR#{unique}"


def normalize_mobile(phone: str) -> str:
    """10-digit mobile — same normalization as OTP / consultation guest flow."""
    return normalize_indian_mobile(phone)


def find_user_by_phone(phone: str) -> dict | None:
    """Return USER row dict or None."""
    cleaned = normalize_mobile(phone)
    if len(cleaned) != 10 or not cleaned.isdigit():
        return None
    rows = user_model.find_by_mobile(cleaned)
    return rows[0] if rows else None


def find_or_create_guest_user(phone: str) -> dict:
    """Find existing USER by phone or create one — shared by checkout and consultation."""
    cleaned = normalize_mobile(phone)
    if len(cleaned) != 10 or not cleaned.isdigit():
        raise ValueError("Valid 10-digit phone required")
    return _find_or_create_mobile_user(cleaned)


def _issue_jwt(user_id: str, mobile: str | None, email: str | None) -> str:
    payload = {
        "sub": user_id,
        "mobile": mobile,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=30),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")


def _find_or_create_mobile_user(mobile: str) -> dict:
    rows = user_model.find_by_mobile(mobile)
    if rows:
        return rows[0]
    user_id = _generate_user_id()
    user_model.create({
        "userId": user_id,
        "name": None,
        "dateOfBirth": None,
        "monthOfBirth": None,
        "yearOfBirth": None,
        "lat": None,
        "lon": None,
        "parentUserId": None,
        "birthHour": None,
        "birthMinute": None,
        "mobile": mobile,
        "gender": None,
        "query": None,
        "consultation_mode": None,
    })
    return user_model.find_by_mobile(mobile)[0]


def _find_or_create_google_user(google_uid: str, email: str, name: str | None) -> dict:
    user = user_model.find_by_google_uid(google_uid)
    if user:
        return user
    # Also check by email in case they already have an account
    user = user_model.find_by_email(email)
    if user:
        user_model.update_google_uid(user["UserId"], google_uid)
        return user_model.find_by_id(user["UserId"])
    user_id = _generate_user_id()
    user_model.create_google_user({
        "userId": user_id,
        "name": name,
        "email": email,
        "google_uid": google_uid,
        "auth_provider": "google",
    })
    return user_model.find_by_google_uid(google_uid)


# ── OTP flow ─────────────────────────────────────────────────────────────────

async def send_otp(mobile: str) -> None:
    from app.integrations.aisensy import send_otp as aisensy_send_otp

    otp_model.invalidate_previous_otps(mobile)
    otp = _generate_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=_OTP_EXPIRY_MINUTES)
    otp_model.create_otp(mobile, otp, expires_at)
    await aisensy_send_otp(phone_number=f"91{mobile}", otp=otp)
    logger.info("OTP sent to %s", mobile)


def verify_otp(mobile: str, otp: str) -> str:
    """Verify OTP and return a JWT. Raises ValueError on failure."""
    row = otp_model.get_latest_otp(mobile)
    if not row:
        raise ValueError("No OTP found for this mobile number")

    expires_at = row["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) > expires_at:
        raise ValueError("OTP has expired")

    attempts = int(row.get("attempts") or 0)
    if attempts >= _OTP_MAX_ATTEMPTS:
        otp_model.mark_verified(row["id"])
        raise ValueError("Too many failed attempts. Request a new OTP")

    if str(row["otp_code"]) != str(otp):
        updated_attempts = otp_model.increment_attempts(row["id"])
        if updated_attempts >= _OTP_MAX_ATTEMPTS:
            otp_model.mark_verified(row["id"])
            raise ValueError("Too many failed attempts. Request a new OTP")
        raise ValueError("Invalid OTP")

    otp_model.mark_verified(row["id"])
    user = _find_or_create_mobile_user(mobile)
    return _issue_jwt(user["UserId"], mobile=mobile, email=user.get("email"))


# ── Google / Firebase flow ────────────────────────────────────────────────────

def verify_google_token(id_token: str) -> str:
    """Verify Firebase ID token and return a JWT. Raises ValueError on failure."""
    from app.core.firebase_init import init_firebase_admin

    if not init_firebase_admin():
        raise ValueError(
            "Firebase not initialised — set FIREBASE_SERVICE_ACCOUNT_PATH or "
            "FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY in .env"
        )

    try:
        from firebase_admin import auth as firebase_auth

        decoded = firebase_auth.verify_id_token(id_token, clock_skew_seconds=60)
    except Exception as exc:
        raise ValueError(f"Firebase token verification failed: {exc}") from exc

    google_uid = decoded["uid"]
    email = decoded.get("email", "")
    name = decoded.get("name")

    user = _find_or_create_google_user(google_uid, email, name)
    return _issue_jwt(user["UserId"], mobile=user.get("MOBILE"), email=email)


def verify_guest_user_id(user_id: str, phone: str) -> bool:
    """True when phone maps to the given user_id in MySQL (guest checkout)."""
    user = find_user_by_phone(phone)
    if not user:
        return False
    return str(user.get("UserId")) == str(user_id).strip()


def resolve_address_user_id(
    authorization: str | None,
    *,
    user_id: str | None = None,
    phone: str | None = None,
) -> str:
    """
    Resolve user id for address APIs: Bearer JWT, or guest user_id + phone verified in DB.
    Raises ValueError with a message suitable for HTTP 401/403 mapping.
    """
    from app.modules.auth.jwt_utils import user_id_from_authorization

    jwt_uid = user_id_from_authorization(authorization)
    if jwt_uid:
        if user_id and str(user_id).strip() != jwt_uid:
            raise ValueError("user_id does not match authenticated session")
        return jwt_uid

    uid = (user_id or "").strip()
    if not uid:
        raise ValueError("Authentication required")

    cleaned = normalize_mobile(phone or "")
    if len(cleaned) != 10 or not cleaned.isdigit():
        raise ValueError("Valid phone required for guest access")

    if not verify_guest_user_id(uid, cleaned):
        raise ValueError("Invalid guest session")

    return uid
