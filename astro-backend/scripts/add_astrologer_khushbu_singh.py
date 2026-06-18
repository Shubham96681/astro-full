"""Create Khushbu Singh in OpenSearch via the astrologers API.

Usage (from astro-backend, with API running):
    python scripts/add_astrologer_khushbu_singh.py
    python scripts/add_astrologer_khushbu_singh.py --api https://api.astronext.ai
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

KHUSHBU_PROFILE_IMAGE = (
    "https://astronext1.s3.ap-south-1.amazonaws.com/Astrologers+Pics/Khushbu+Singh.jpeg"
)

KHUSHBU_SINGH = {
    "name": "Khushbu Singh",
    "display_name": "Khushbu Singh",
    "gender": "female",
    "languages": ["Hindi"],
    "expertise": [
        "Vedic Astrology",
        "Kundli Matching",
        "Marriage & Relationship",
        "Career Guidance",
        "Business Guidance",
        "Finance & Wealth",
        "Health Astrology",
        "Education Guidance",
    ],
    "experience_years": 7,
    "bio": (
        "My name is Khushboo Singh. I am a well-known Vedic astrologer based in Ayodhya, "
        "with over 7 years of dedicated experience in astrology and spiritual guidance. "
        "I specialize in horoscope analysis, Kundli matching, career and marriage guidance, "
        "and Vedic remedies. Referred by Prince Tiwari."
    ),
    "title": "Vedic Astrologer",
    "primary_expertise": "Vedic Astrology",
    "profile_image": KHUSHBU_PROFILE_IMAGE,
    "cover_image": KHUSHBU_PROFILE_IMAGE,
    "specialities": [
        {"name": "Kundli Matching", "description": "Marriage compatibility and relationship guidance"},
        {"name": "Career Guidance", "description": "Career direction and professional decisions"},
        {"name": "Vedic Remedies", "description": "Personalized remedies based on ancient Vedic principles"},
    ],
    "rating": 0.0,
    "total_reviews": 0,
    "consultation_count": 0,
    "price_per_minute": 499 / 15,
    "session_prices": {"15": 499, "30": 999, "45": 1497, "60": 1996},
    "currency": "INR",
    "consultation_type": "call",
    "is_live": False,
    "country": "India",
    "state": "Uttar Pradesh",
    "city": "Ayodhya",
    "status": "approved",
    "is_verified": True,
    "is_active": True,
}


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--api", default="http://127.0.0.1:8000", help="FastAPI base URL")
    args = parser.parse_args()
    base = args.api.rstrip("/")
    api = f"{base}/api/v1/astrologers"

    async with httpx.AsyncClient(timeout=60.0) as client:
        search = await client.get(f"{api}/search", params={"q": "Khushbu Singh", "size": 20})
        if search.is_success:
            for row in search.json().get("data", []):
                name = (row.get("display_name") or row.get("name") or "").lower()
                if "khushbu" in name or "khushboo" in name:
                    patch = await client.patch(
                        f"{api}/{row['id']}",
                        json={
                            "profile_image": KHUSHBU_PROFILE_IMAGE,
                            "cover_image": KHUSHBU_PROFILE_IMAGE,
                        },
                    )
                    if patch.is_success:
                        body = patch.json()
                        print(json.dumps({"status": "updated_image", "astrologer": body}, indent=2))
                        return
                    print(f"ERROR patch {patch.status_code}: {patch.text[:500]}", file=sys.stderr)
                    sys.exit(1)

        res = await client.post(api, json=KHUSHBU_SINGH)
        if res.status_code == 201:
            body = res.json()
            print(json.dumps({"status": "created", "astrologer": body}, indent=2))
            return

        print(f"ERROR {res.status_code}: {res.text[:500]}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
