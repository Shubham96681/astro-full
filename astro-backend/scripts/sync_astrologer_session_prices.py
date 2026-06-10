"""Push canonical session prices to OpenSearch. Run from astro-backend:

    python scripts/sync_astrologer_session_prices.py
"""
import asyncio
import json
import sys
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.modules.astrologers.canonical_session_prices import (
    lookup_canonical_session_prices,
    slug_base,
)

API = "http://127.0.0.1:8000/api/v1/astrologers"


async def main() -> None:
    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.get(f"{API}?page=1&size=100")
        res.raise_for_status()
        rows = res.json().get("data", [])

        updated = 0
        skipped = 0
        for row in rows:
            prices = lookup_canonical_session_prices(
                row["slug"],
                row.get("display_name") or row.get("name") or "",
            )
            if not prices:
                skipped += 1
                print(f"SKIP {row.get('display_name')} ({slug_base(row['slug'])})")
                continue
            patch = {"session_prices": prices}
            r = await client.patch(f"{API}/{row['id']}", json=patch)
            if r.is_success:
                updated += 1
                body = r.json()
                print(
                    f"OK  {row.get('display_name')} ({slug_base(row['slug'])}) "
                    f"15m=₹{body.get('session_prices', {}).get('15')}"
                )
            else:
                print(f"FAIL {row.get('display_name')}: {r.status_code} {r.text[:160]}")

        print(json.dumps({"total": len(rows), "updated": updated, "skipped": skipped}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
