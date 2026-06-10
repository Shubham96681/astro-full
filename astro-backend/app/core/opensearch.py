"""Reusable AWS OpenSearch Service client.

Supports:
  - Basic Auth  (OPENSEARCH_AUTH_TYPE=basic)  → AsyncOpenSearch via aiohttp
  - AWS SigV4   (OPENSEARCH_AUTH_TYPE=sigv4)  → sync OpenSearch + asyncio.to_thread

Expose a single module-level singleton: opensearch_client
"""
import asyncio
import logging
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


class OpenSearchClientManager:
    """Singleton manager that lazily builds the appropriate client on first use."""

    def __init__(self):
        self._async_client = None   # AsyncOpenSearch (basic auth)
        self._sync_client = None    # OpenSearch      (sigv4)

    # ------------------------------------------------------------------
    # Internal builders
    # ------------------------------------------------------------------

    def _get_hosts(self) -> List[Dict]:
        from app.core.config import settings
        return [{"host": settings.OPENSEARCH_HOST, "port": settings.OPENSEARCH_PORT}]

    def _common_kwargs(self) -> Dict[str, Any]:
        from app.core.config import settings
        return {
            "hosts": self._get_hosts(),
            "use_ssl": settings.OPENSEARCH_USE_SSL,
            "verify_certs": settings.OPENSEARCH_VERIFY_CERTS,
            "ssl_show_warn": False,
            "retry_on_timeout": True,
            "max_retries": 3,
            "timeout": 30,
        }

    def _build_async_client(self):
        from app.core.config import settings
        from opensearchpy import AsyncOpenSearch

        kwargs = self._common_kwargs()
        kwargs["http_auth"] = (settings.OPENSEARCH_USERNAME, settings.OPENSEARCH_PASSWORD)
        logger.info("Building AsyncOpenSearch client (basic auth)")
        return AsyncOpenSearch(**kwargs)

    def _build_sync_client(self):
        from app.core.config import settings
        from opensearchpy import OpenSearch, RequestsHttpConnection
        import boto3
        from requests_aws4auth import AWS4Auth

        region = settings.OPENSEARCH_REGION or settings.AWS_DEFAULT_REGION
        session = boto3.Session(
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=region,
        )
        creds = session.get_credentials().resolve()
        awsauth = AWS4Auth(
            creds.access_key,
            creds.secret_key,
            region,
            "es",
            session_token=creds.token,
        )

        kwargs = self._common_kwargs()
        kwargs["http_auth"] = awsauth
        kwargs["connection_class"] = RequestsHttpConnection
        logger.info("Building sync OpenSearch client (SigV4 / IAM auth)")
        return OpenSearch(**kwargs)

    # ------------------------------------------------------------------
    # Client accessors
    # ------------------------------------------------------------------

    def _use_sigv4(self) -> bool:
        from app.core.config import settings
        return settings.OPENSEARCH_AUTH_TYPE == "sigv4"

    def get_client(self):
        """Return the active client (async or sync depending on auth type)."""
        if self._use_sigv4():
            if self._sync_client is None:
                self._sync_client = self._build_sync_client()
            return self._sync_client
        if self._async_client is None:
            self._async_client = self._build_async_client()
        return self._async_client

    # ------------------------------------------------------------------
    # Async wrappers (route handlers call these)
    # ------------------------------------------------------------------

    async def _call(self, fn, *args, **kwargs):
        """Run fn(*args, **kwargs) directly if async client, else via to_thread."""
        import inspect
        if self._use_sigv4():
            return await asyncio.to_thread(fn, *args, **kwargs)
        result = fn(*args, **kwargs)
        if inspect.isawaitable(result):
            return await result
        return result

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def ping(self) -> bool:
        try:
            client = self.get_client()
            result = await self._call(client.ping)
            logger.info("OpenSearch ping: OK")
            return bool(result)
        except Exception as exc:
            logger.error("OpenSearch ping failed: %s", exc)
            return False

    async def index_exists(self, index: str) -> bool:
        try:
            client = self.get_client()
            result = await self._call(client.indices.exists, index=index)
            return bool(result)
        except Exception as exc:
            logger.error("index_exists('%s') failed: %s", index, exc)
            return False

    async def create_index(self, index: str, body: dict) -> dict:
        client = self.get_client()
        result = await self._call(client.indices.create, index=index, body=body)
        logger.info("Index '%s' created", index)
        return result

    async def put_mapping(self, index: str, properties: dict) -> dict:
        client = self.get_client()
        return await self._call(
            client.indices.put_mapping,
            index=index,
            body={"properties": properties},
        )

    async def delete_index(self, index: str) -> dict:
        client = self.get_client()
        result = await self._call(client.indices.delete, index=index)
        logger.info("Index '%s' deleted", index)
        return result

    async def index_document(
        self, index: str, document: dict, doc_id: Optional[str] = None
    ) -> dict:
        client = self.get_client()
        kwargs: Dict[str, Any] = {
            "index": index,
            "body": document,
            "refresh": "true",  # visible immediately in Kibana / search
        }
        if doc_id:
            kwargs["id"] = doc_id
        return await self._call(client.index, **kwargs)

    async def bulk_index(self, index: str, documents: List[dict]) -> dict:
        """Bulk-index a list of documents using the OpenSearch bulk API."""
        client = self.get_client()
        body = []
        for doc in documents:
            body.append({"index": {"_index": index}})
            body.append(doc)
        result = await self._call(client.bulk, body=body)
        errors = result.get("errors", False)
        if errors:
            logger.warning("Bulk index into '%s' completed with errors", index)
        else:
            logger.info("Bulk indexed %d documents into '%s'", len(documents), index)
        return result

    async def update_document(self, index: str, doc_id: str, document: dict) -> dict:
        client = self.get_client()
        return await self._call(
            client.update,
            index=index,
            id=doc_id,
            body={"doc": document},
            refresh="true",
        )

    async def get_document(self, index: str, doc_id: str) -> Optional[dict]:
        """Return document source, or None if missing / invalid id (slug lookups use search)."""
        try:
            from opensearchpy.exceptions import NotFoundError
        except ImportError:
            logger.warning("opensearchpy not installed — get_document unavailable")
            return None
        try:
            client = self.get_client()
            result = await self._call(client.get, index=index, id=doc_id)
            return result.get("_source")
        except NotFoundError:
            return None
        except Exception as exc:
            logger.warning("get_document('%s', '%s'): %s", index, doc_id, exc)
            return None

    async def search(self, index: str, query: dict) -> dict:
        client = self.get_client()
        return await self._call(client.search, index=index, body=query)

    async def delete_document(self, index: str, doc_id: str) -> dict:
        client = self.get_client()
        return await self._call(client.delete, index=index, id=doc_id)

    async def close(self) -> None:
        if self._async_client is not None:
            try:
                await self._async_client.close()
                logger.info("AsyncOpenSearch client closed")
            except Exception as exc:
                logger.warning("Error closing AsyncOpenSearch client: %s", exc)


opensearch_client = OpenSearchClientManager()
