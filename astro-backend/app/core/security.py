"""Startup validation and shared security helpers."""
from __future__ import annotations

import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

_UNSAFE_JWT_SECRETS = frozenset({
    "",
    "change-me-in-production",
    "astronext-dev-secret-change-in-production",
})

_PLACEHOLDER_OPENSEARCH_PASSWORDS = frozenset({
    "Astro#2314",
    "changeme",
    "password",
})


def is_production_env() -> bool:
    return (settings.APP_ENV or "development").lower() in {"production", "staging"}


def validate_settings_on_startup() -> None:
    """Fail fast when production is misconfigured."""
    if not is_production_env():
        logger.info("APP_ENV=%s — relaxed security validation", settings.APP_ENV)
        return

    secret = (settings.JWT_SECRET or "").strip()
    if secret in _UNSAFE_JWT_SECRETS or len(secret) < 32:
        raise RuntimeError(
            "JWT_SECRET must be a strong random value (32+ chars) when APP_ENV is production/staging"
        )

    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise RuntimeError("PAYU_MERCHANT_KEY and PAYU_SALT are required in production/staging")

    if "test.payu.in" in (settings.PAYU_BASE_URL or ""):
        logger.warning("PAYU_BASE_URL points to test PayU in production/staging")

    pwd = (settings.OPENSEARCH_PASSWORD or "").strip()
    if pwd in _PLACEHOLDER_OPENSEARCH_PASSWORDS:
        logger.warning("OPENSEARCH_PASSWORD looks like a placeholder — rotate before production")

    if not settings.ASTROLOGY_API_AUTH:
        raise RuntimeError("ASTROLOGY_API_AUTH is required in production/staging")
