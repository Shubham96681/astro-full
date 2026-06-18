"""Canonical astrologer taglines — applied when enriching OpenSearch documents."""
from __future__ import annotations

import re
from typing import Optional

from app.modules.astrologers.canonical_session_prices import NAME_TO_SLUG_BASE

_LEGACY_SLUG_SUFFIX = re.compile(r"^[a-f0-9]{8}$")

TAGLINES_BY_SLUG_BASE: dict[str, str] = {
    "pravat-kumar-kar": (
        "Trusted for his precision-driven insights and analytical expertise, Pravat Kumar Kar "
        "combines the scientific accuracy of KP Astrology, Numerology, and personalized remedies "
        "to help individuals make confident decisions, overcome challenges, and achieve meaningful "
        "progress in life."
    ),
    "pravaat": (
        "Trusted for his precision-driven insights and analytical expertise, Pravat Kumar Kar "
        "combines the scientific accuracy of KP Astrology, Numerology, and personalized remedies "
        "to help individuals make confident decisions, overcome challenges, and achieve meaningful "
        "progress in life."
    ),
    "pramod-sharma": (
        "Trusted by thousands and guided by years of expertise in Vedic Astrology, Vastu, and "
        "Numerology, helping individuals make confident life decisions through accurate predictions, "
        "practical remedies, and authentic spiritual wisdom."
    ),
    "satya-swarup": (
        "Combining the timeless principles of Vedic Astrology, Numerology, and Vastu to deliver "
        "meaningful guidance, practical solutions, and lasting positive transformation."
    ),
    "sathya-swarup-panda": (
        "Combining the timeless principles of Vedic Astrology, Numerology, and Vastu to deliver "
        "meaningful guidance, practical solutions, and lasting positive transformation."
    ),
    "dr-sribatsha-khadiratna": (
        "Trusted by thousands for his expertise in Astrology and Maha Vastu, Dr. Sribatsha "
        "Khadiratna combines scholarly excellence, practical wisdom, and personalized guidance to "
        "help individuals achieve balance, prosperity, and lasting success."
    ),
    "shribastha-khadiratna": (
        "Trusted by thousands for his expertise in Astrology and Maha Vastu, Dr. Sribatsha "
        "Khadiratna combines scholarly excellence, practical wisdom, and personalized guidance to "
        "help individuals achieve balance, prosperity, and lasting success."
    ),
    "shubhra-narang": (
        "With over 17 years of experience in Tarot, Astrology, Nadi, Vastu, and NLP, Shubhra "
        "Narang empowers individuals with intuitive insights, compassionate guidance, and practical "
        "solutions that inspire clarity, confidence, and lasting transformation."
    ),
    "tarot-shourya": (
        "Trusted by clients across Canada, UAE, Australia, and beyond, Tarot Shourya delivers "
        "accurate, intuitive, and results-driven tarot guidance that helps individuals gain clarity, "
        "confidence, and direction in life's most important decisions."
    ),
    "alka-shukla": (
        "Helping individuals find clarity in love, relationships, and life through intuitive "
        "insights, honest guidance, and meaningful spiritual direction."
    ),
    "shrikant": (
        "Trusted for blending the precision of KP Astrology, Numerology, and intuitive wisdom to "
        "help individuals gain clarity, confidence, and direction in life's most important decisions."
    ),
    "durga-shankar": (
        "Odisha's renowned Vedic Astrologer, trusted by thousands and backed by the experience of "
        "guiding 10,000+ lives, offering accurate predictions, effective remedies, and genuine Vedic "
        "insights for meaningful and lasting transformation."
    ),
    "pandit-durga-prasanna-sahoo": (
        "Odisha's renowned Vedic Astrologer, trusted by thousands and backed by the experience of "
        "guiding 10,000+ lives, offering accurate predictions, effective remedies, and genuine Vedic "
        "insights for meaningful and lasting transformation."
    ),
    "khushbu-singh": (
        "A well-known Vedic astrologer based in Ayodhya with over 7 years of experience, known for "
        "insightful interpretations, compassionate guidance, and practical remedies rooted in ancient "
        "Vedic principles."
    ),
}


def _slug_base(slug: str) -> str:
    if "-" not in slug:
        return slug
    base, suffix = slug.rsplit("-", 1)
    if base and _LEGACY_SLUG_SUFFIX.match(suffix):
        return base
    return slug


def lookup_canonical_tagline(slug: str, name: str = "") -> Optional[str]:
    key = _slug_base(slug or "")
    if key in TAGLINES_BY_SLUG_BASE:
        return TAGLINES_BY_SLUG_BASE[key]
    mapped = NAME_TO_SLUG_BASE.get((name or "").lower().strip())
    if mapped and mapped in TAGLINES_BY_SLUG_BASE:
        return TAGLINES_BY_SLUG_BASE[mapped]
    return None
