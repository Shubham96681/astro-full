"""Session pricing helpers — OpenSearch is the source of truth."""
from __future__ import annotations

from typing import Dict, Mapping, Optional

from app.modules.astrologers.canonical_session_prices import (
    lookup_canonical_session_prices,
    repair_legacy_session_prices,
)

STANDARD_DURATIONS = (15, 30, 45, 60)


def normalize_session_prices(raw: Optional[Mapping]) -> Dict[str, float]:
    if not raw:
        return {}
    out: Dict[str, float] = {}
    for key, value in raw.items():
        if value is None:
            continue
        out[str(key)] = float(value)
    return out


def derive_session_prices(price_per_minute: float) -> Dict[str, float]:
    base15 = price_per_minute * 15
    return {
        "15": base15,
        "30": base15 * 2,
        "45": base15 * 3,
        "60": base15 * 4,
    }


def enrich_session_prices(doc: dict) -> Dict[str, float]:
    stored = normalize_session_prices(doc.get("session_prices"))
    if stored:
        return stored

    slug = str(doc.get("slug") or "")
    name = str(doc.get("display_name") or doc.get("name") or "")
    canonical = lookup_canonical_session_prices(slug, name)
    if canonical:
        return canonical

    ppm = float(doc.get("price_per_minute") or 0)
    legacy = repair_legacy_session_prices(ppm)
    if legacy:
        return legacy

    if ppm > 0:
        return derive_session_prices(ppm)
    return {}


def price_per_minute_from_session_prices(session_prices: Mapping[str, float]) -> Optional[float]:
    price15 = session_prices.get("15")
    if price15 is None:
        return None
    return float(price15) / 15


def session_price_for_duration(session_prices: Mapping[str, float], duration_minutes: int) -> Optional[float]:
    key = str(duration_minutes)
    if key in session_prices:
        return float(session_prices[key])
    price15 = session_prices.get("15")
    if price15 is not None and duration_minutes % 15 == 0:
        return float(price15) * (duration_minutes / 15)
    return None
