"""Astrologer repository — data access layer for the OpenSearch 'astrologers' index."""
import logging
from typing import Any, Dict, Optional

from app.core.opensearch import opensearch_client
from app.core.opensearch_indices import ASTROLOGERS_INDEX

logger = logging.getLogger(__name__)

_SORTABLE = {"rating", "experience_years", "consultation_count", "created_at"}


class AstrologerRepository:

    async def create(self, astrologer_id: str, document: dict) -> dict:
        return await opensearch_client.index_document(
            index=ASTROLOGERS_INDEX,
            document=document,
            doc_id=astrologer_id,
        )

    async def get_by_id(self, astrologer_id: str) -> Optional[dict]:
        return await opensearch_client.get_document(
            index=ASTROLOGERS_INDEX,
            doc_id=astrologer_id,
        )

    async def get_by_slug(self, slug: str) -> Optional[dict]:
        body = {
            "query": {"term": {"slug": slug}},
            "size": 1,
        }
        result = await opensearch_client.search(index=ASTROLOGERS_INDEX, query=body)
        hits = result["hits"]["hits"]
        if not hits:
            return None
        return hits[0]["_source"]

    async def get_by_slug_prefix(self, base_slug: str) -> Optional[dict]:
        """Resolve `shrikant` when stored slug is `shrikant-53bba0d1`."""
        body = {
            "query": {
                "bool": {
                    "should": [
                        {"term": {"slug": base_slug}},
                        {"prefix": {"slug": f"{base_slug}-"}},
                    ],
                    "minimum_should_match": 1,
                }
            },
            "size": 1,
            "sort": [{"created_at": {"order": "desc"}}],
        }
        result = await opensearch_client.search(index=ASTROLOGERS_INDEX, query=body)
        hits = result["hits"]["hits"]
        if not hits:
            return None
        return hits[0]["_source"]

    async def slug_exists(self, slug: str, exclude_id: Optional[str] = None) -> bool:
        doc = await self.get_by_slug(slug)
        if doc is None:
            return False
        if exclude_id and doc.get("id") == exclude_id:
            return False
        return True

    async def update(self, astrologer_id: str, updates: dict) -> dict:
        return await opensearch_client.update_document(
            index=ASTROLOGERS_INDEX,
            doc_id=astrologer_id,
            document=updates,
        )

    async def delete(self, astrologer_id: str) -> dict:
        return await opensearch_client.delete_document(
            index=ASTROLOGERS_INDEX,
            doc_id=astrologer_id,
        )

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
    ) -> Dict[str, Any]:
        filters = []

        if language:
            filters.append({"term": {"languages": language}})
        if expertise:
            filters.append({"term": {"expertise": expertise}})
        if verified is not None:
            filters.append({"term": {"is_verified": verified}})
        if status:
            filters.append({"term": {"status": status}})
        if is_live is not None:
            filters.append({"term": {"is_live": is_live}})
        if min_experience is not None:
            filters.append({"range": {"experience_years": {"gte": min_experience}}})
        if max_price is not None:
            filters.append({"range": {"price_per_minute": {"lte": max_price}}})

        sort_field = sort_by if sort_by in _SORTABLE else "created_at"
        sort_dir = "asc" if sort_order == "asc" else "desc"

        if filters:
            query_clause = {"bool": {"filter": filters}}
        else:
            query_clause = {"match_all": {}}

        body = {
            "query": query_clause,
            "sort": [{sort_field: {"order": sort_dir}}],
            "from": (page - 1) * size,
            "size": size,
        }

        return await opensearch_client.search(index=ASTROLOGERS_INDEX, query=body)

    async def search(
        self,
        q: str,
        page: int = 1,
        size: int = 20,
    ) -> Dict[str, Any]:
        body = {
            "query": {
                "multi_match": {
                    "query": q,
                    "fields": [
                        "name^3",
                        "name.autocomplete^2",
                        "display_name^3",
                        "display_name.autocomplete^2",
                        "title^2",
                        "tagline",
                        "bio",
                        "primary_expertise",
                        "expertise.text^2",
                        "specialities.name^2",
                        "specialities.description",
                    ],
                    "type": "best_fields",
                    "fuzziness": "AUTO",
                }
            },
            "from": (page - 1) * size,
            "size": size,
        }

        return await opensearch_client.search(index=ASTROLOGERS_INDEX, query=body)


astrologer_repository = AstrologerRepository()
