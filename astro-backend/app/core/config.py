from pydantic_settings import BaseSettings
import os
from pathlib import Path
from dotenv import load_dotenv

# Always load astro-backend/.env regardless of process cwd
_BACKEND_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(_BACKEND_ROOT / ".env")

class Settings(BaseSettings):
    APP_ENV: str = os.getenv("APP_ENV", "development")
    ADMIN_API_KEY: str = os.getenv("ADMIN_API_KEY", "")
    LEGACY_USER_API_ENABLED: str = os.getenv("LEGACY_USER_API_ENABLED", "")
    ENABLE_CHAT_SUBSCRIPTION_GRANT: bool = (
        os.getenv("ENABLE_CHAT_SUBSCRIPTION_GRANT", "false").lower() == "true"
    )
    ASTROLOGY_API_AUTH: str = os.getenv("ASTROLOGY_API_AUTH", "")

    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY")
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY")
    AWS_DEFAULT_REGION: str = os.getenv("AWS_DEFAULT_REGION")
    MYSQL_HOST: str = os.getenv("MYSQL_HOST") or os.getenv("DB_HOST") or ""
    MYSQL_USER: str = os.getenv("MYSQL_USER") or os.getenv("DB_USER") or ""
    MYSQL_PASSWORD: str = os.getenv("MYSQL_PASSWORD") or os.getenv("DB_PASSWORD") or ""
    MYSQL_DATABASE: str = os.getenv("MYSQL_DATABASE") or os.getenv("DB_NAME") or ""
    MYSQL_PORT: int = int(os.getenv("MYSQL_PORT") or os.getenv("DB_PORT") or "3306")

    @staticmethod
    def mysql_configured() -> bool:
        host = (os.getenv("MYSQL_HOST") or os.getenv("DB_HOST") or "").strip()
        user = (os.getenv("MYSQL_USER") or os.getenv("DB_USER") or "").strip()
        return bool(host and user and "your-db-host" not in host)
    MODEL_NAME: str = "gpt-4o-mini"
    FREE_QUESTION_LIMIT: int = 5

    # AWS OpenSearch Service
    OPENSEARCH_HOST: str = os.getenv("OPENSEARCH_HOST", "")
    OPENSEARCH_PORT: int = int(os.getenv("OPENSEARCH_PORT", "443"))
    OPENSEARCH_USERNAME: str = os.getenv("OPENSEARCH_USERNAME", "")
    OPENSEARCH_PASSWORD: str = os.getenv("OPENSEARCH_PASSWORD", "")
    OPENSEARCH_REGION: str = os.getenv("OPENSEARCH_REGION", "")
    OPENSEARCH_USE_SSL: bool = os.getenv("OPENSEARCH_USE_SSL", "true").lower() == "true"
    OPENSEARCH_VERIFY_CERTS: bool = os.getenv("OPENSEARCH_VERIFY_CERTS", "true").lower() == "true"
    # "basic" uses username/password; "sigv4" uses AWS IAM credentials
    OPENSEARCH_AUTH_TYPE: str = os.getenv("OPENSEARCH_AUTH_TYPE", "basic")
    OPENSEARCH_INDEX_PREFIX: str = os.getenv("OPENSEARCH_INDEX_PREFIX", "")
    # Replicas per shard. AWS multi-AZ domains with 3 zones require
    # (shards * (replicas + 1)) to be a multiple of 3 — use 2 with 1 shard.
    OPENSEARCH_NUMBER_OF_REPLICAS: int = int(os.getenv("OPENSEARCH_NUMBER_OF_REPLICAS", "2"))
    # Set to "true" to make startup fail when OpenSearch is unreachable
    OPENSEARCH_REQUIRED: bool = os.getenv("OPENSEARCH_REQUIRED", "false").lower() == "true"

    # PayU (test: https://test.payu.in/_payment)
    PAYU_MERCHANT_KEY: str = os.getenv("PAYU_MERCHANT_KEY", "")
    PAYU_SALT: str = os.getenv("PAYU_SALT", "")
    PAYU_BASE_URL: str = os.getenv("PAYU_BASE_URL", "https://test.payu.in/_payment")
    PAYU_SUCCESS_URL: str = os.getenv(
        "PAYU_SUCCESS_URL", "http://localhost:8000/api/v1/payments/payu/return"
    )
    PAYU_FAILURE_URL: str = os.getenv(
        "PAYU_FAILURE_URL", "http://localhost:8000/api/v1/payments/payu/return"
    )
    # Optional — PayU advanced APIs (256-bit RSA private key)
    PAYU_RSA_PRIVATE_KEY: str = os.getenv("PAYU_RSA_PRIVATE_KEY", "")
    FRONTEND_BASE_URL: str = os.getenv("FRONTEND_BASE_URL", "http://localhost:3000")
    BACKEND_BASE_URL: str = os.getenv("BACKEND_BASE_URL", "http://localhost:8000")
    # Shopify Admin API (order sync after PayU payment)
    SHOPIFY_MYSHOPIFY_DOMAIN: str = os.getenv("SHOPIFY_MYSHOPIFY_DOMAIN", "")
    SHOPIFY_API_KEY: str = os.getenv("SHOPIFY_API_KEY", "")
    SHOPIFY_API_SECRET: str = os.getenv("SHOPIFY_API_SECRET", "")
    SHOPIFY_ADMIN_ACCESS_TOKEN: str = os.getenv("SHOPIFY_ADMIN_ACCESS_TOKEN", "")
    SHOPIFY_API_VERSION: str = os.getenv("SHOPIFY_API_VERSION", "2024-01")

    # Booking notifications — comma-separated 10-digit numbers (no +91)
    BOOKING_ALERT_NUMBERS: str = os.getenv("BOOKING_ALERT_NUMBERS", "")
    AISENSY_BOOKING_USER_CAMPAIGN: str = os.getenv("AISENSY_BOOKING_USER_CAMPAIGN", "astronext_booking_user")
    AISENSY_BOOKING_TEAM_CAMPAIGN: str = os.getenv("AISENSY_BOOKING_TEAM_CAMPAIGN", "astronext_booking_team")
    ASTROLOGER_PROFILE_FORM_URL: str = os.getenv("ASTROLOGER_PROFILE_FORM_URL", "")
    AISENSY_ENROLMENT_INVOICE_CAMPAIGN: str = os.getenv("AISENSY_ENROLMENT_INVOICE_CAMPAIGN", "astronext_enrolment_invoice")
    AISENSY_ENROLMENT_CONFIRM_CAMPAIGN: str = os.getenv("AISENSY_ENROLMENT_CONFIRM_CAMPAIGN", "astronext_enrolment_confirm")

    # Auth
    JWT_SECRET: str = os.getenv("JWT_SECRET", "change-me-in-production")
    # AiSensy campaign name for OTP template
    AISENSY_OTP_CAMPAIGN: str = os.getenv("AISENSY_OTP_CAMPAIGN", "OTP Campaign")
    # Firebase — paste values from the downloaded service-account JSON
    FIREBASE_SERVICE_ACCOUNT_PATH: str = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "")
    FIREBASE_PROJECT_ID: str = os.getenv("FIREBASE_PROJECT_ID", "")
    FIREBASE_PRIVATE_KEY_ID: str = os.getenv("FIREBASE_PRIVATE_KEY_ID", "")
    # Private key: paste the full PEM string; literal \n in .env is fine
    FIREBASE_PRIVATE_KEY: str = os.getenv("FIREBASE_PRIVATE_KEY", "")
    FIREBASE_CLIENT_EMAIL: str = os.getenv("FIREBASE_CLIENT_EMAIL", "")
    FIREBASE_CLIENT_ID: str = os.getenv("FIREBASE_CLIENT_ID", "")
    FIREBASE_CLIENT_CERT_URL: str = os.getenv("FIREBASE_CLIENT_CERT_URL", "")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()


def legacy_user_api_enabled() -> bool:
    raw = (settings.LEGACY_USER_API_ENABLED or "").strip().lower()
    if raw in {"1", "true", "yes"}:
        return True
    if raw in {"0", "false", "no"}:
        return False
    return (settings.APP_ENV or "development").lower() not in {"production", "staging"}