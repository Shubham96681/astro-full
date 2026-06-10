"""OpenSearch index definitions and startup initialisation.

On application startup call `initialize_indices()`:
  - verifies the connection
  - creates any missing indices with their mappings
  - logs success / failure without crashing the app (unless OPENSEARCH_REQUIRED=true)
"""
import logging

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Index names
# ---------------------------------------------------------------------------

ASTROLOGERS_INDEX_BASE = "astrologers"


def resolve_index_name(base: str) -> str:
    """Apply OPENSEARCH_INDEX_PREFIX (e.g. stage_ + astrologers → stage_astrologers)."""
    from app.core.config import settings

    return f"{settings.OPENSEARCH_INDEX_PREFIX}{base}"


ASTROLOGERS_INDEX = resolve_index_name(ASTROLOGERS_INDEX_BASE)

# ---------------------------------------------------------------------------
# Astrologer index mapping
# ---------------------------------------------------------------------------

def _index_settings() -> dict:
    from app.core.config import settings

    return {
        "number_of_shards": 1,
        "number_of_replicas": settings.OPENSEARCH_NUMBER_OF_REPLICAS,
    }


ASTROLOGERS_MAPPING: dict = {
    "settings": {
        **_index_settings(),
        "analysis": {
            "analyzer": {
                "autocomplete_analyzer": {
                    "type": "custom",
                    "tokenizer": "edge_ngram_tokenizer",
                    "filter": ["lowercase"],
                },
                "autocomplete_search_analyzer": {
                    "type": "custom",
                    "tokenizer": "standard",
                    "filter": ["lowercase"],
                },
            },
            "tokenizer": {
                "edge_ngram_tokenizer": {
                    "type": "edge_ngram",
                    "min_gram": 2,
                    "max_gram": 15,
                    "token_chars": ["letter", "digit"],
                }
            },
        },
    },
    "mappings": {
        "properties": {
            # --- Identity ---
            "id": {"type": "keyword"},
            "slug": {"type": "keyword"},
            # --- Name fields: full-text + keyword + autocomplete ---
            "name": {
                "type": "text",
                "analyzer": "standard",
                "fields": {
                    "keyword": {"type": "keyword"},
                    "autocomplete": {
                        "type": "text",
                        "analyzer": "autocomplete_analyzer",
                        "search_analyzer": "autocomplete_search_analyzer",
                    },
                },
            },
            "display_name": {
                "type": "text",
                "analyzer": "standard",
                "fields": {
                    "keyword": {"type": "keyword"},
                    "autocomplete": {
                        "type": "text",
                        "analyzer": "autocomplete_analyzer",
                        "search_analyzer": "autocomplete_search_analyzer",
                    },
                },
            },
            # --- Filterable keyword fields ---
            "gender": {"type": "keyword"},
            "languages": {"type": "keyword"},
            "expertise": {
                "type": "keyword",
                "fields": {
                    # text sub-field for multi_match full-text search on expertise
                    "text": {"type": "text", "analyzer": "standard"},
                },
            },
            # --- Numeric fields (range filters + sorting) ---
            "experience_years": {"type": "integer"},
            "rating": {"type": "float"},
            "total_reviews": {"type": "integer"},
            "consultation_count": {"type": "integer"},
            "price_per_minute": {"type": "float"},
            "session_prices": {
                "type": "object",
                "properties": {
                    "15": {"type": "float"},
                    "30": {"type": "float"},
                    "45": {"type": "float"},
                    "60": {"type": "float"},
                },
            },
            # --- Full-text bio ---
            "bio": {"type": "text", "analyzer": "standard"},
            # --- Product page hero ---
            "title": {
                "type": "text",
                "analyzer": "standard",
                "fields": {"keyword": {"type": "keyword"}},
            },
            "tagline": {"type": "text", "analyzer": "standard"},
            "primary_expertise": {"type": "keyword"},
            "specialities": {
                "type": "object",
                "properties": {
                    "name": {"type": "keyword"},
                    "description": {"type": "text", "analyzer": "standard"},
                },
            },
            # --- Consultation booking ---
            "consultation_price": {"type": "float"},
            "currency": {"type": "keyword"},
            "consultation_duration_min": {"type": "integer"},
            "consultation_duration_max": {"type": "integer"},
            "consultation_type": {"type": "keyword"},
            "is_live": {"type": "boolean"},
            # --- Non-indexed media URLs ---
            "profile_image": {"type": "keyword", "index": False},
            "cover_image": {"type": "keyword", "index": False},
            # --- Location filters ---
            "country": {"type": "keyword"},
            "state": {"type": "keyword"},
            "city": {"type": "keyword"},
            # --- Status / boolean filters ---
            "status": {"type": "keyword"},
            "is_verified": {"type": "boolean"},
            "is_active": {"type": "boolean"},
            # --- Date fields for sorting ---
            "created_at": {"type": "date"},
            "updated_at": {"type": "date"},
        }
    },
}

# Registry: (index_name, mapping_body)  — extend when adding new modules
INDEX_REGISTRY = [
    (ASTROLOGERS_INDEX, ASTROLOGERS_MAPPING),
]


# ---------------------------------------------------------------------------
# Startup helper
# ---------------------------------------------------------------------------

async def initialize_indices() -> None:
    """Create all registered indices if they do not already exist.

    Failures are logged as warnings but never raise unless the exception
    is a hard connection error and OPENSEARCH_REQUIRED is true (handled
    by the caller in main.py lifespan).
    """
    from app.core.opensearch import opensearch_client

    from app.core.config import settings

    if settings.OPENSEARCH_INDEX_PREFIX:
        logger.info(
            "OpenSearch index prefix: %r (astrologers → %s)",
            settings.OPENSEARCH_INDEX_PREFIX,
            ASTROLOGERS_INDEX,
        )

    for index_name, mapping in INDEX_REGISTRY:
        try:
            exists = await opensearch_client.index_exists(index_name)
            if exists:
                logger.info("OpenSearch index already exists: %s", index_name)
                try:
                    await opensearch_client.put_mapping(
                        index_name, mapping["mappings"]["properties"]
                    )
                    logger.info("OpenSearch mapping updated: %s", index_name)
                except Exception as map_exc:
                    logger.warning(
                        "Could not update mapping for '%s' (non-fatal): %s",
                        index_name,
                        map_exc,
                    )
                continue
            await opensearch_client.create_index(index_name, mapping)
            logger.info("OpenSearch index created: %s", index_name)
        except Exception as exc:
            # "resource_already_exists_exception" means a concurrent startup
            # already created the index — safe to ignore.
            if "resource_already_exists_exception" in str(exc).lower():
                logger.info(
                    "Index '%s' already exists (concurrent creation, safe to ignore)",
                    index_name,
                )
            else:
                logger.warning(
                    "Could not create index '%s' (non-fatal): %s",
                    index_name,
                    exc,
                )
