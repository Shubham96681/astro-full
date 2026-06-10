"""Astrologer API routes — /api/v1/astrologers"""
import logging
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query

from app.modules.astrologers.astrologer_schemas import (
    AstrologerResponse,
    CreateAstrologerRequest,
    PaginatedAstrologerResponse,
    SearchAstrologerResponse,
    UpdateAstrologerRequest,
)
from app.modules.astrologers.astrologer_service import astrologer_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/astrologers", tags=["Astrologers"])


@router.post("", response_model=AstrologerResponse, status_code=201)
async def create_astrologer(request: CreateAstrologerRequest):
    """Store a new astrologer document in OpenSearch."""
    try:
        return await astrologer_service.create(request)
    except Exception as exc:
        logger.error("create_astrologer failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


# NOTE: /search must be declared before /{astrologer_id} so FastAPI does not
# treat the literal string "search" as an ID path parameter.
@router.get("/search", response_model=SearchAstrologerResponse)
async def search_astrologers(
    q: str = Query(..., description="Full-text search query"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(20, ge=1, le=100, description="Results per page"),
):
    """Search astrologers by name, display_name, bio, or expertise using multi_match."""
    try:
        return await astrologer_service.search(q=q, page=page, size=size)
    except Exception as exc:
        logger.error("search_astrologers failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("", response_model=PaginatedAstrologerResponse)
async def list_astrologers(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    language: Optional[str] = Query(None, description="Filter by language (e.g. Hindi)"),
    expertise: Optional[str] = Query(None, description="Filter by expertise (e.g. Vedic Astrology)"),
    verified: Optional[bool] = Query(None, description="Filter by is_verified"),
    status: Optional[str] = Query(None, description="Filter by status (approved / pending / ...)"),
    min_experience: Optional[int] = Query(None, ge=0, description="Minimum years of experience"),
    max_price: Optional[float] = Query(None, ge=0, description="Maximum price per minute"),
    is_live: Optional[bool] = Query(None, description="Filter by live availability"),
    sort_by: Literal["rating", "experience_years", "consultation_count", "created_at"] = Query(
        "created_at"
    ),
    sort_order: Literal["asc", "desc"] = Query("desc"),
):
    """List astrologers with optional filters and sorting."""
    try:
        return await astrologer_service.list(
            page=page,
            size=size,
            language=language,
            expertise=expertise,
            verified=verified,
            status=status,
            min_experience=min_experience,
            max_price=max_price,
            is_live=is_live,
            sort_by=sort_by,
            sort_order=sort_order,
        )
    except Exception as exc:
        logger.error("list_astrologers failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


@router.patch("/{astrologer_id}", response_model=AstrologerResponse)
async def update_astrologer(astrologer_id: str, request: UpdateAstrologerRequest):
    """Partially update an astrologer. Slug and id cannot be changed."""
    try:
        astrologer = await astrologer_service.update(astrologer_id, request)
        if astrologer is None:
            raise HTTPException(status_code=404, detail="Astrologer not found")
        return astrologer
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("update_astrologer failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


@router.delete("/{astrologer_id}", status_code=204)
async def delete_astrologer(astrologer_id: str):
    """Delete an astrologer by ID."""
    try:
        deleted = await astrologer_service.delete(astrologer_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Astrologer not found")
        return None
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("delete_astrologer failed: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/{astrologer_id}", response_model=AstrologerResponse)
async def get_astrologer(astrologer_id: str):
    """Get an astrologer by ID."""
    try:
        astrologer = await astrologer_service.get_by_id(astrologer_id)
    except Exception as exc:
        logger.error("get_astrologer failed for %s: %s", astrologer_id, exc)
        raise HTTPException(status_code=500, detail="Failed to load astrologer") from exc
    if astrologer is None:
        raise HTTPException(status_code=404, detail="Astrologer not found")
    return astrologer
