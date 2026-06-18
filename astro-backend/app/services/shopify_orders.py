"""Push paid store orders to Shopify Admin API."""
from __future__ import annotations

import logging
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

_TOKEN_CACHE: dict[str, Any] = {"token": "", "expires_at": 0.0}

ORDER_CREATE_MUTATION = """
mutation OrderCreate($order: OrderCreateOrderInput!) {
  orderCreate(order: $order) {
    order { id name legacyResourceId }
    userErrors { field message }
  }
}
"""

PRODUCT_VARIANT_QUERY = """
query ProductVariant($id: ID!) {
  product(id: $id) {
    variants(first: 1) {
      edges { node { id } }
    }
  }
}
"""


def _shop_host() -> str | None:
    raw = (settings.SHOPIFY_MYSHOPIFY_DOMAIN or "").strip()
    host = raw.replace("https://", "").replace("http://", "").strip("/")
    return host if host.endswith(".myshopify.com") else None


def _resolve_admin_token() -> str | None:
    import time

    env = (settings.SHOPIFY_ADMIN_ACCESS_TOKEN or "").strip()
    if env.startswith("shpat_") or env.startswith("atkn_"):
        return env

    client_id = (settings.SHOPIFY_API_KEY or "").strip()
    client_secret = (settings.SHOPIFY_API_SECRET or "").strip()
    host = _shop_host()
    if not client_id or not client_secret or not host:
        return env or None

    now = time.time()
    if _TOKEN_CACHE["token"] and _TOKEN_CACHE["expires_at"] > now + 60:
        return _TOKEN_CACHE["token"]

    try:
        res = httpx.post(
            f"https://{host}/admin/oauth/access_token",
            data={
                "grant_type": "client_credentials",
                "client_id": client_id,
                "client_secret": client_secret,
            },
            timeout=15.0,
        )
        if not res.is_success:
            logger.warning("Shopify OAuth token exchange failed: %s", res.text[:200])
            return env or None
        data = res.json()
        token = data.get("access_token", "")
        if token:
            _TOKEN_CACHE["token"] = token
            _TOKEN_CACHE["expires_at"] = now + float(data.get("expires_in", 86_400))
        return token or None
    except Exception as exc:
        logger.warning("Shopify OAuth token exchange error: %s", exc)
        return env or None


async def _admin_graphql(query: str, variables: dict) -> dict:
    host = _shop_host()
    token = _resolve_admin_token()
    if not host or not token:
        raise RuntimeError("Shopify Admin API is not configured")

    api_version = (settings.SHOPIFY_API_VERSION or "2024-01").strip()
    url = f"https://{host}/admin/api/{api_version}/graphql.json"
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(
            url,
            headers={
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": token,
            },
            json={"query": query, "variables": variables},
        )
        if res.status_code == 401:
            _TOKEN_CACHE["token"] = ""
            _TOKEN_CACHE["expires_at"] = 0.0
            logger.error("Shopify Admin API 401 — check API key/secret or reinstall app")
        res.raise_for_status()
        return res.json()


# ISO 3166-2 codes for Indian states/UTs (Shopify provinceCode for countryCode IN).
_INDIAN_STATE_CODES: dict[str, str] = {
    "andaman and nicobar islands": "AN",
    "andhra pradesh": "AP",
    "arunachal pradesh": "AR",
    "assam": "AS",
    "bihar": "BR",
    "chandigarh": "CH",
    "chhattisgarh": "CG",
    "dadra and nagar haveli and daman and diu": "DH",
    "delhi": "DL",
    "goa": "GA",
    "gujarat": "GJ",
    "haryana": "HR",
    "himachal pradesh": "HP",
    "jammu and kashmir": "JK",
    "jharkhand": "JH",
    "karnataka": "KA",
    "kerala": "KL",
    "ladakh": "LA",
    "lakshadweep": "LD",
    "madhya pradesh": "MP",
    "maharashtra": "MH",
    "manipur": "MN",
    "meghalaya": "ML",
    "mizoram": "MZ",
    "nagaland": "NL",
    "odisha": "OR",
    "puducherry": "PY",
    "punjab": "PB",
    "rajasthan": "RJ",
    "sikkim": "SK",
    "tamil nadu": "TN",
    "telangana": "TG",
    "tripura": "TR",
    "uttar pradesh": "UP",
    "uttarakhand": "UK",
    "west bengal": "WB",
}


def _indian_province_code(state: str) -> str | None:
    key = state.strip().lower()
    return _INDIAN_STATE_CODES.get(key) if key else None


def _parse_address(address: str) -> tuple[str, str, str, str]:
    """Parse checkout address: line1, city, state, pincode."""
    parts = [p.strip() for p in address.split(",") if p.strip()]
    if len(parts) >= 4:
        pincode = parts[-1]
        state = parts[-2]
        city = parts[-3]
        line1 = ", ".join(parts[:-3])
        return line1, city, state, pincode
    if len(parts) == 3:
        pincode = parts[-1]
        city = parts[-2]
        line1 = parts[0]
        return line1, city, "", pincode
    if len(parts) == 2:
        return parts[0], parts[1], "", ""
    return address.strip(), "", "", ""


def _split_name(full_name: str) -> tuple[str, str]:
    parts = full_name.strip().split(None, 1)
    if not parts:
        return "Customer", ""
    if len(parts) == 1:
        return parts[0][:60], ""
    return parts[0][:60], parts[1][:60]


async def _variant_id_for_product(product_id: int) -> str | None:
    gid = f"gid://shopify/Product/{product_id}"
    payload = await _admin_graphql(PRODUCT_VARIANT_QUERY, {"id": gid})
    if payload.get("errors"):
        logger.warning("Shopify variant lookup errors: %s", payload["errors"])
        return None
    edges = (
        payload.get("data", {})
        .get("product", {})
        .get("variants", {})
        .get("edges", [])
    )
    if not edges:
        return None
    return edges[0]["node"]["id"]


async def sync_paid_order_to_shopify(order: dict) -> str | None:
    """Create a paid order in Shopify. Returns Shopify order GID or None."""
    txnid = order.get("txnid", "")
    if order.get("shopify_order_id"):
        return order["shopify_order_id"]

    try:
        return await _sync_paid_order_to_shopify_impl(order)
    except Exception as exc:
        logger.error("Shopify sync failed for txnid=%s: %s", txnid, exc)
        return None


async def _sync_paid_order_to_shopify_impl(order: dict) -> str | None:
    items = []
    try:
        import json

        raw_items = json.loads(order.get("items_json") or "[]")
    except (TypeError, json.JSONDecodeError):
        raw_items = []

    line_items = []
    for item in raw_items:
        product_id = int(item.get("product_id") or 0)
        qty = int(item.get("qty") or 1)
        if product_id <= 0:
            continue
        variant_id = await _variant_id_for_product(product_id)
        if not variant_id:
            logger.warning("No Shopify variant for product_id=%s", product_id)
            continue
        line_items.append({"variantId": variant_id, "quantity": max(1, qty)})

    if not line_items:
        logger.warning("Shopify sync skipped — no line items for txnid=%s", order.get("txnid"))
        return None

    line1, city, state, pincode = _parse_address(order.get("address", ""))
    first_name, last_name = _split_name(order.get("customer_name", "Customer"))
    phone = str(order.get("phone", "")).strip()
    email = str(order.get("email", "")).strip() or f"{phone}@astronext.local"
    total_inr = f'{order.get("total_paise", 0) / 100:.2f}'
    txnid = order.get("txnid", "")

    shipping_address: dict[str, Any] = {
        "firstName": first_name,
        "lastName": last_name or first_name,
        "address1": line1,
        "city": city,
        "zip": pincode,
        "countryCode": "IN",
        "phone": f"+91{phone[-10:]}" if phone else None,
    }
    if state:
        shipping_address["province"] = state
        province_code = _indian_province_code(state)
        if province_code:
            shipping_address["provinceCode"] = province_code

    order_input: dict[str, Any] = {
        "email": email,
        "phone": f"+91{phone[-10:]}" if phone else None,
        "note": f"AstroNext PayU checkout · txnid {txnid}",
        "tags": ["astronext", "payu"],
        "lineItems": line_items,
        "shippingAddress": shipping_address,
        "financialStatus": "PAID",
        "transactions": [
            {
                "kind": "SALE",
                "status": "SUCCESS",
                "amountSet": {
                    "shopMoney": {"amount": total_inr, "currencyCode": "INR"},
                },
            }
        ],
    }

    payload = await _admin_graphql(ORDER_CREATE_MUTATION, {"order": order_input})
    if payload.get("errors"):
        logger.error("Shopify orderCreate GraphQL errors: %s", payload["errors"])
        return None

    result = payload.get("data", {}).get("orderCreate", {})
    user_errors = result.get("userErrors") or []
    if user_errors:
        logger.error("Shopify orderCreate userErrors: %s", user_errors)
        return None

    shopify_order = result.get("order")
    if not shopify_order:
        return None

    shopify_id = shopify_order.get("id") or ""
    logger.info(
        "Shopify order created: %s (%s) for txnid=%s",
        shopify_order.get("name"),
        shopify_id,
        txnid,
    )
    return shopify_id
