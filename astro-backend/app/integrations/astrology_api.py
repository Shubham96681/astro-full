"""AstrologyAPI PDF client.

Ports the axios calls from AstroNextAPI `report.controller.js`. URL, Basic-auth
header and payload contract are preserved verbatim to keep behavior identical to
the Node source of truth.

Set ASTROLOGY_API_AUTH in .env (full "Basic …" value).
"""
import httpx

from app.core.config import settings

BASE_URL = "https://pdf.astrologyapi.com/v1"


def _auth_header() -> str:
    auth = (settings.ASTROLOGY_API_AUTH or "").strip()
    if not auth:
        raise RuntimeError("ASTROLOGY_API_AUTH is not configured")
    return auth if auth.lower().startswith("basic ") else f"Basic {auth}"

# Node's axios has no explicit timeout (infinite). We use a generous finite
# timeout to avoid hung requests while still allowing slow PDF generation.
_TIMEOUT = httpx.Timeout(120.0)


async def generate_pdf(endpoint: str, payload: dict) -> dict:
    """POST a JSON payload to one of the *_horoscope_pdf endpoints.

    endpoint: 'basic_horoscope_pdf' | 'mini_horoscope_pdf' | 'pro_horoscope_pdf'
    Returns the parsed JSON body (equivalent to axios `response.data`).
    """
    async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
        response = await client.post(
            f"{BASE_URL}/{endpoint}",
            json=payload,
            headers={"Authorization": AUTH_HEADER},
        )
        response.raise_for_status()
        return response.json()


async def match_making(encoded_payload: str) -> dict:
    """POST a urlencoded payload to /match_making_pdf (x-www-form-urlencoded)."""
    async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
        response = await client.post(
            f"{BASE_URL}/match_making_pdf",
            content=encoded_payload,
            headers={
                "Authorization": AUTH_HEADER,
                "Content-Type": "application/x-www-form-urlencoded",
            },
        )
        response.raise_for_status()
        return response.json()
