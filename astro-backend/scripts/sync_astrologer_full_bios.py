"""Sync full astrologer bios to OpenSearch. Run from astro-backend: python scripts/sync_astrologer_full_bios.py"""
import asyncio
import json
from pathlib import Path

import httpx

API = "http://127.0.0.1:8000/api/v1/astrologers"

# slug base -> full bio (must match astronext3/src/content/astrologerFullBios.ts keys)
BIOS_PATH = Path(__file__).resolve().parents[2] / "astronext3" / "src" / "content" / "astrologerFullBios.ts"


def _load_bios_from_ts() -> dict[str, str]:
    """Minimal parse: read TS file and extract slug->bio via regex on export object."""
    import re

    text = BIOS_PATH.read_text(encoding="utf-8")
    bios: dict[str, str] = {}
    pattern = re.compile(r"'([a-z0-9-]+)':\s*`([\s\S]*?)`(?:,|\s*\})", re.MULTILINE)
    for match in pattern.finditer(text):
        key, body = match.group(1), match.group(2)
        bios[key] = body.strip()
    return bios


def _slug_base(slug: str) -> str:
    parts = slug.rsplit("-", 1)
    if len(parts) == 2 and len(parts[1]) == 8 and all(c in "0123456789abcdef" for c in parts[1].lower()):
        return parts[0]
    return slug


async def main() -> None:
    bios = _load_bios_from_ts()
    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.get(f"{API}?page=1&size=100")
        res.raise_for_status()
        rows = res.json().get("data", [])

        updated = 0
        for row in rows:
            base = _slug_base(row["slug"])
            full = bios.get(base)
            if not full:
                continue
            patch = {"bio": full}
            r = await client.patch(f"{API}/{row['id']}", json=patch)
            if r.is_success:
                updated += 1
                print(f"OK  {row['display_name']} ({base})")
            else:
                print(f"FAIL {row['display_name']}: {r.status_code} {r.text[:120]}")

        print(json.dumps({"total": len(rows), "updated": updated}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
