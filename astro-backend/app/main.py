import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await _startup()
    yield
    await _shutdown()


async def _startup() -> None:
    from app.core.firebase_init import init_firebase_admin
    from app.core.config import settings
    from app.core.security import validate_settings_on_startup

    validate_settings_on_startup()
    from app.core.opensearch import opensearch_client
    from app.core.opensearch_indices import initialize_indices

    init_firebase_admin()

    if not settings.OPENSEARCH_HOST:
        logger.warning("OPENSEARCH_HOST not configured — skipping OpenSearch startup")
        return

    try:
        reachable = await opensearch_client.ping()
        if not reachable:
            msg = "OpenSearch host is not reachable"
            if settings.OPENSEARCH_REQUIRED:
                raise RuntimeError(msg)
            logger.warning("%s — continuing without OpenSearch", msg)
            return

        logger.info("OpenSearch connected")
        await initialize_indices()

    except RuntimeError:
        raise
    except Exception as exc:
        if settings.OPENSEARCH_REQUIRED:
            raise RuntimeError(f"OpenSearch startup failed: {exc}") from exc
        logger.warning("OpenSearch startup failed (non-fatal): %s", exc)


async def _shutdown() -> None:
    from app.core.opensearch import opensearch_client
    try:
        await opensearch_client.close()
    except Exception:
        pass


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://astronext.ai",
        "https://www.astronext.ai",
        "https://stage.astronext.ai",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Existing routes (unchanged) ────────────────────────────────────────────
from app.api.routes import chat, users, reports  # noqa: E402

app.include_router(chat.router)
app.include_router(users.router)
app.include_router(reports.router)

# ── OpenSearch / Astrologer routes ─────────────────────────────────────────
from app.api.routes import astrologers, health, auth, consultation_payments, store_payments, addresses, enrolment_payments  # noqa: E402

app.include_router(astrologers.router)
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(consultation_payments.router)
app.include_router(store_payments.router)
app.include_router(addresses.router)
app.include_router(enrolment_payments.router)
