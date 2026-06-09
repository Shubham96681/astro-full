"""Health check routes."""
import logging

from fastapi import APIRouter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/health", tags=["Health"])


@router.get("/opensearch")
async def opensearch_health():
    """Check AWS OpenSearch Service connectivity."""
    from app.core.opensearch import opensearch_client

    is_healthy = await opensearch_client.ping()
    return {
        "status": "healthy" if is_healthy else "unhealthy",
        "opensearch": is_healthy,
    }
