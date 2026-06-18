"""Astrologer service — business logic layer."""
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from app.modules.astrologers.astrologer_repository import astrologer_repository
from app.modules.astrologers.canonical_taglines import lookup_canonical_tagline
from app.modules.astrologers.pricing import (
    derive_session_prices,
    enrich_session_prices,
    normalize_session_prices,
    price_per_minute_from_session_prices,
)
from app.modules.astrologers.astrologer_schemas import (
    AstrologerResponse,
    CreateAstrologerRequest,
    PaginatedAstrologerResponse,
    SearchAstrologerResponse,
    UpdateAstrologerRequest,
)

logger = logging.getLogger(__name__)

_IMMUTABLE_ON_UPDATE = frozenset({"id", "slug", "created_at"})


def _slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_]+", "-", text)
    text = re.sub(r"-+", "-", text)
    return text.strip("-")


_LEGACY_SLUG_SUFFIX = re.compile(r"^[a-f0-9]{8}$")


def _slug_base(slug_or_param: str) -> str:
    """Extract `shrikant` from `shrikant-53bba0d1`; keep plain slugs unchanged."""
    if "-" not in slug_or_param:
        return slug_or_param
    base, suffix = slug_or_param.rsplit("-", 1)
    if base and _LEGACY_SLUG_SUFFIX.match(suffix):
        return base
    return slug_or_param


def _prepare_document(doc: dict) -> dict:
    prepared = dict(doc)
    session_prices = enrich_session_prices(prepared)
    prepared["session_prices"] = session_prices
    ppm = price_per_minute_from_session_prices(session_prices)
    if ppm is not None:
        prepared["price_per_minute"] = ppm
    tagline = lookup_canonical_tagline(
        str(prepared.get("slug") or ""),
        str(prepared.get("display_name") or prepared.get("name") or ""),
    )
    if tagline:
        prepared["tagline"] = tagline
    return prepared


def _hits_to_responses(hits: list) -> List[AstrologerResponse]:
    return [AstrologerResponse(**_prepare_document(hit["_source"])) for hit in hits]


def _apply_pricing_updates(updates: dict) -> dict:
    if "session_prices" not in updates:
        return updates
    session_prices = normalize_session_prices(updates["session_prices"])
    updates["session_prices"] = session_prices
    ppm = price_per_minute_from_session_prices(session_prices)
    if ppm is not None:
        updates["price_per_minute"] = ppm
    return updates


def _document_from_create(request: CreateAstrologerRequest, astrologer_id: str, slug: str, now: str) -> dict:
    return {
        "id": astrologer_id,
        "slug": slug,
        "name": request.name,
        "display_name": request.display_name,
        "gender": request.gender,
        "languages": request.languages,
        "expertise": request.expertise,
        "experience_years": request.experience_years,
        "bio": request.bio,
        "title": request.title,
        "tagline": request.tagline,
        "primary_expertise": request.primary_expertise,
        "specialities": [s.model_dump() for s in request.specialities],
        "profile_image": request.profile_image,
        "cover_image": request.cover_image,
        "rating": request.rating,
        "total_reviews": request.total_reviews,
        "consultation_count": request.consultation_count,
        "price_per_minute": request.price_per_minute,
        "session_prices": normalize_session_prices(request.session_prices),
        "consultation_price": request.consultation_price,
        "currency": request.currency,
        "consultation_duration_min": request.consultation_duration_min,
        "consultation_duration_max": request.consultation_duration_max,
        "consultation_type": request.consultation_type,
        "is_live": request.is_live,
        "country": request.country,
        "state": request.state,
        "city": request.city,
        "status": request.status,
        "is_verified": request.is_verified,
        "is_active": request.is_active,
        "created_at": now,
        "updated_at": now,
    }


class AstrologerService:

    async def create(self, request: CreateAstrologerRequest) -> AstrologerResponse:
        astrologer_id = str(uuid.uuid4())
        slug = f"{_slugify(request.display_name)}-{astrologer_id[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        document = _document_from_create(request, astrologer_id, slug, now)
        if not document.get("session_prices"):
            document["session_prices"] = derive_session_prices(document["price_per_minute"])
        document = _apply_pricing_updates(document)

        await astrologer_repository.create(astrologer_id, document)
        logger.info("Astrologer created: id=%s slug=%s", astrologer_id, slug)
        return AstrologerResponse(**_prepare_document(document))

    async def update(
        self, astrologer_id: str, request: UpdateAstrologerRequest
    ) -> Optional[AstrologerResponse]:
        existing = await astrologer_repository.get_by_id(astrologer_id)
        if existing is None:
            return None

        updates = request.model_dump(exclude_unset=True)
        for key in _IMMUTABLE_ON_UPDATE:
            updates.pop(key, None)

        if "specialities" in updates and updates["specialities"] is not None:
            updates["specialities"] = [
                s if isinstance(s, dict) else s.model_dump() for s in updates["specialities"]
            ]

        if not updates:
            return AstrologerResponse(**_prepare_document(existing))

        updates = _apply_pricing_updates(updates)
        updates["updated_at"] = datetime.now(timezone.utc).isoformat()
        await astrologer_repository.update(astrologer_id, updates)
        merged = {**existing, **updates}
        logger.info("Astrologer updated: id=%s", astrologer_id)
        return AstrologerResponse(**_prepare_document(merged))

    async def get_by_id(self, astrologer_id: str) -> Optional[AstrologerResponse]:
        doc = await astrologer_repository.get_by_id(astrologer_id)
        if doc is None:
            doc = await astrologer_repository.get_by_slug(astrologer_id)
        if doc is None:
            doc = await astrologer_repository.get_by_slug_prefix(_slug_base(astrologer_id))
        if doc is None:
            return None
        return AstrologerResponse(**_prepare_document(doc))

    async def delete(self, astrologer_id: str) -> bool:
        existing = await astrologer_repository.get_by_id(astrologer_id)
        if existing is None:
            return False
        await astrologer_repository.delete(astrologer_id)
        logger.info("Astrologer deleted: id=%s", astrologer_id)
        return True

    async def list(
        self,
        page: int = 1,
        size: int = 20,
        language: Optional[str] = None,
        expertise: Optional[str] = None,
        verified: Optional[bool] = None,
        status: Optional[str] = None,
        min_experience: Optional[int] = None,
        max_price: Optional[float] = None,
        is_live: Optional[bool] = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> PaginatedAstrologerResponse:
        result = await astrologer_repository.list(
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
        total = result["hits"]["total"]["value"]
        hits = result["hits"]["hits"]
        pages = (total + size - 1) // size if total > 0 else 0

        return PaginatedAstrologerResponse(
            total=total,
            page=page,
            size=size,
            pages=pages,
            data=_hits_to_responses(hits),
        )

    async def search(
        self,
        q: str,
        page: int = 1,
        size: int = 20,
    ) -> SearchAstrologerResponse:
        result = await astrologer_repository.search(q=q, page=page, size=size)
        total = result["hits"]["total"]["value"]
        hits = result["hits"]["hits"]

        return SearchAstrologerResponse(
            total=total,
            page=page,
            size=size,
            query=q,
            data=_hits_to_responses(hits),
        )


astrologer_service = AstrologerService()
