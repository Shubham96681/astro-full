"""Canonical consultation session prices (INR) — official rate card."""
from __future__ import annotations

import re
from typing import Dict, Optional

# slug base (without -xxxxxxxx suffix) -> 15/30/45/60 min INR
SESSION_PRICES_BY_SLUG_BASE: Dict[str, Dict[str, float]] = {
    "pramod-sharma": {"15": 1050, "30": 2100, "45": 3150, "60": 4200},
    "alka-shukla": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "nidhi-dwivedi": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "tarot-shourya": {"15": 1050, "30": 2100, "45": 3150, "60": 4200},
    "shrikant": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "shubhra-narang": {"15": 1050, "30": 2100, "45": 3150, "60": 4200},
    "kriti-joshi": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "pravaat": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "pravat-kumar-kar": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "durga-shankar": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "pandit-durga-prasanna-sahoo": {"15": 550, "30": 1100, "45": 1650, "60": 2200},
    "satya-swarup": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "sathya-swarup-panda": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "dr-sribatsha-khadiratna": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "shribastha-khadiratna": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "jyoti-sharma": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "astrologer-jyoti-sharma": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "sushree-bibhuprada-b-priyadarshini": {"15": 250, "30": 500, "45": 750, "60": 1000},
    "khushbu-singh": {"15": 499, "30": 999, "45": 1497, "60": 1996},
}

NAME_TO_SLUG_BASE: Dict[str, str] = {
    "pramod sharma": "pramod-sharma",
    "alka shukla": "alka-shukla",
    "nidhi dwivedi": "nidhi-dwivedi",
    "tarot shourya": "tarot-shourya",
    "shrikant krushnaa dhabadgaonkar": "shrikant",
    "shubhra narang": "shubhra-narang",
    "kriti joshi": "kriti-joshi",
    "pravat kumar kar": "pravat-kumar-kar",
    "pandit durga prasanna sahoo": "durga-shankar",
    "satya swarup panda": "satya-swarup",
    "sathya swarup panda": "satya-swarup",
    "dr. sribatsha khadiratna": "dr-sribatsha-khadiratna",
    "sribatsha khadiratna": "dr-sribatsha-khadiratna",
    "dr shubhra narang": "shubhra-narang",
    "dr. shubhra narang": "shubhra-narang",
    "astrologer jyoti sharma": "jyoti-sharma",
    "jyoti sharma": "jyoti-sharma",
    "sushree bibhuprada b. priyadarshini": "sushree-bibhuprada-b-priyadarshini",
    "khushbu singh": "khushbu-singh",
    "khushboo singh": "khushbu-singh",
}

_LEGACY_THIRTY_MIN_AS_PPM: Dict[float, Dict[str, float]] = {
    2100.0: SESSION_PRICES_BY_SLUG_BASE["pramod-sharma"],
    1100.0: SESSION_PRICES_BY_SLUG_BASE["alka-shukla"],
    500.0: SESSION_PRICES_BY_SLUG_BASE["pravaat"],
}


def slug_base(slug: str) -> str:
    parts = slug.rsplit("-", 1)
    if len(parts) == 2 and re.fullmatch(r"[a-f0-9]{8}", parts[1]):
        return parts[0]
    return slug


def lookup_canonical_session_prices(slug: str, display_name: str = "") -> Optional[Dict[str, float]]:
    base = slug_base(slug or "")
    if base in SESSION_PRICES_BY_SLUG_BASE:
        return dict(SESSION_PRICES_BY_SLUG_BASE[base])
    normalized = (display_name or "").lower().strip()
    mapped = NAME_TO_SLUG_BASE.get(normalized)
    if mapped and mapped in SESSION_PRICES_BY_SLUG_BASE:
        return dict(SESSION_PRICES_BY_SLUG_BASE[mapped])
    return None


def repair_legacy_session_prices(price_per_minute: float) -> Optional[Dict[str, float]]:
    """Older records stored the 30-min session total in price_per_minute."""
    legacy = _LEGACY_THIRTY_MIN_AS_PPM.get(float(price_per_minute))
    if legacy:
        return dict(legacy)
    return None
