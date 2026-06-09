"""Firebase Admin SDK — initialise once from service-account JSON or env vars."""
import logging
import os
from pathlib import Path

logger = logging.getLogger(__name__)

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_DEFAULT_JSON = _BACKEND_ROOT.parent / "astronext-1f436-firebase-adminsdk-fbsvc-bd8ee7aa78.json"


def init_firebase_admin() -> bool:
    """Return True when Firebase Admin is ready."""
    try:
        import firebase_admin
    except ImportError:
        logger.warning("firebase-admin not installed — Google login disabled")
        return False

    if firebase_admin._apps:
        return True

    from app.core.config import settings

    json_path = settings.FIREBASE_SERVICE_ACCOUNT_PATH.strip()
    if not json_path:
        candidate = _BACKEND_ROOT.parent / "astronext-1f436-firebase-adminsdk-fbsvc-bd8ee7aa78.json"
        if candidate.exists():
            json_path = str(candidate)

    if json_path and Path(json_path).exists():
        try:
            from firebase_admin import credentials as fb_creds

            firebase_admin.initialize_app(fb_creds.Certificate(json_path))
            logger.info("Firebase Admin SDK initialised from %s", json_path)
            return True
        except Exception as exc:
            logger.warning("Firebase init from JSON failed: %s", exc)

    if not (settings.FIREBASE_PROJECT_ID and settings.FIREBASE_CLIENT_EMAIL and settings.FIREBASE_PRIVATE_KEY):
        logger.warning(
            "Firebase not configured — set FIREBASE_SERVICE_ACCOUNT_PATH or "
            "FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY"
        )
        return False

    try:
        from firebase_admin import credentials as fb_creds

        firebase_admin.initialize_app(
            fb_creds.Certificate({
                "type": "service_account",
                "project_id": settings.FIREBASE_PROJECT_ID,
                "private_key_id": settings.FIREBASE_PRIVATE_KEY_ID,
                "private_key": settings.FIREBASE_PRIVATE_KEY.replace("\\n", "\n"),
                "client_email": settings.FIREBASE_CLIENT_EMAIL,
                "client_id": settings.FIREBASE_CLIENT_ID,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
                "client_x509_cert_url": settings.FIREBASE_CLIENT_CERT_URL,
            })
        )
        logger.info("Firebase Admin SDK initialised (project: %s)", settings.FIREBASE_PROJECT_ID)
        return True
    except Exception as exc:
        logger.warning("Firebase init failed: %s", exc)
        return False
