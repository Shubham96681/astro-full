"""Store checkout PayU routes — /api/v1/payments/payu"""
import asyncio
import html
import json
import logging
import urllib.parse

from fastapi import APIRouter, Header, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse

from app.core.config import settings
from app.modules.auth.jwt_utils import user_id_from_authorization
from app.modules.orders import store_order_model
from app.modules.orders.order_schemas import (
    OrderStatusResponse,
    PayuFormField,
    PayuInitRequest,
    PayuInitResponse,
)
from app.modules.users import user_model
from app.services.payu import build_request_hash, build_response_hash, verify_response_hash
from app.utils.phone import normalize_indian_mobile

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/payments", tags=["Store Payments"])


def _inr_from_paise(paise: int) -> str:
    return f"{paise / 100:.2f}"


def _paise_from_inr(amount: float) -> int:
    return int(round(amount * 100))


def _productinfo(items: list) -> str:
    names = [item.name for item in items[:3]]
    label = ", ".join(names)
    if len(items) > 3:
        label += f" +{len(items) - 3} more"
    return (label or "AstroNext Order")[:100]


def _ensure_payu() -> None:
    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise HTTPException(
            status_code=503,
            detail="PayU is not configured. Set PAYU_MERCHANT_KEY and PAYU_SALT in .env",
        )


def _normalize_mobile(raw: str) -> str:
    return normalize_indian_mobile(raw)


async def _sync_order_to_shopify(txnid: str, *, attempts: int = 3) -> str | None:
    """Create Shopify order with retries — used on PayU success and manual retry."""
    from app.services.shopify_orders import sync_paid_order_to_shopify

    for attempt in range(attempts):
        order = store_order_model.get_by_txnid(txnid)
        if not order:
            return None
        existing = (order.get("shopify_order_id") or "").strip()
        if existing:
            return existing
        if order.get("status") != "paid":
            return None

        shopify_id = await sync_paid_order_to_shopify(order)
        if shopify_id:
            store_order_model.set_shopify_order_id(txnid, shopify_id)
            return shopify_id

        if attempt < attempts - 1:
            await asyncio.sleep(2**attempt)

    logger.error(
        "Shopify order not created for txnid=%s after %s attempts — "
        "POST /orders/%s/sync-shopify to retry",
        txnid,
        attempts,
        txnid,
    )
    return None


def _resolve_phone(body: PayuInitRequest, authorization: str | None) -> tuple[str, str | None]:
    """Resolve phone from DB first, then request body — never in URL responses."""
    uid = user_id_from_authorization(authorization) or (body.user_id.strip() if body.user_id else None)
    body_phone = _normalize_mobile(body.phone or "")

    if uid:
        user = user_model.find_by_id(uid)
        db_phone = _normalize_mobile(str(user.get("MOBILE") or "")) if user else ""
        if db_phone and len(db_phone) == 10:
            return db_phone, uid
        if body_phone and len(body_phone) == 10:
            if user and not db_phone:
                try:
                    user_model.update_mobile(uid, body_phone)
                except Exception:
                    logger.warning("Could not save mobile for user %s", uid)
            return body_phone, uid
        raise HTTPException(
            status_code=400,
            detail="Please enter your mobile number for delivery and payment.",
        )

    if body_phone and len(body_phone) == 10:
        return body_phone, uid

    raise HTTPException(
        status_code=400,
        detail="Please enter a valid 10-digit mobile number.",
    )


def _build_payu_fields(order: dict, txnid: str, amount: str, productinfo: str) -> list[PayuFormField]:
    firstname = str(order["customer_name"]).strip().split()[0][:60]
    email = str(order["email"]).strip()
    phone = str(order["phone"]).strip()
    request_hash = build_request_hash(
        key=settings.PAYU_MERCHANT_KEY,
        txnid=txnid,
        amount=amount,
        productinfo=productinfo,
        firstname=firstname,
        email=email,
        salt=settings.PAYU_SALT,
        udf1=str(order["id"]),
    )
    return [
        PayuFormField(name="key", value=settings.PAYU_MERCHANT_KEY),
        PayuFormField(name="txnid", value=txnid),
        PayuFormField(name="amount", value=amount),
        PayuFormField(name="productinfo", value=productinfo),
        PayuFormField(name="firstname", value=firstname),
        PayuFormField(name="email", value=email),
        PayuFormField(name="phone", value=phone),
        PayuFormField(name="surl", value=settings.PAYU_SUCCESS_URL),
        PayuFormField(name="furl", value=settings.PAYU_FAILURE_URL),
        PayuFormField(name="hash", value=request_hash),
        PayuFormField(name="service_provider", value="payu_paisa"),
        PayuFormField(name="udf1", value=str(order["id"])),
        PayuFormField(name="address1", value=str(order["address"]).strip()[:100]),
    ]


def _payu_html_form(action: str, fields: list[PayuFormField]) -> str:
    inputs = "".join(
        f'<input type="hidden" name="{html.escape(f.name)}" value="{html.escape(f.value)}" />'
        for f in fields
    )
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Redirecting to PayU…</title></head>
<body onload="document.forms[0].submit()">
<p>Redirecting to secure payment…</p>
<form method="post" action="{html.escape(action)}">{inputs}
<noscript><button type="submit">Continue to PayU</button></noscript>
</form></body></html>"""


@router.post("/payu/init", response_model=PayuInitResponse)
async def payu_init(body: PayuInitRequest, authorization: str = Header(None)):
    try:
        store_order_model.ensure_table()
    except Exception as exc:
        logger.error("payu_init ensure_table failed: %s", exc)
        raise HTTPException(status_code=503, detail="Order database unavailable") from exc

    server_total_paise = _paise_from_inr(body.subtotal) + _paise_from_inr(body.delivery)
    client_total_paise = _paise_from_inr(body.total)
    if server_total_paise != client_total_paise:
        raise HTTPException(status_code=400, detail="Order total mismatch")

    phone, _uid = _resolve_phone(body, authorization)
    email = (body.email or "").strip() or f"{phone.replace(' ', '')}@astronext.local"

    order_id, txnid = store_order_model.create_order({
        "customer_name": body.customer_name.strip(),
        "phone": phone,
        "email": email,
        "address": body.address.strip(),
        "items_json": json.dumps([item.model_dump() for item in body.items]),
        "subtotal_paise": _paise_from_inr(body.subtotal),
        "delivery_paise": _paise_from_inr(body.delivery),
        "total_paise": client_total_paise,
        "payment_method": body.payment_method,
        "delivery_slot": body.delivery_slot,
        "coupon": body.coupon,
        "status": "cod" if body.payment_method == "cod" else "pending",
    })

    if body.payment_method == "cod":
        return PayuInitResponse(order_id=order_id, txnid=txnid, cod=True)

    _ensure_payu()
    return PayuInitResponse(order_id=order_id, txnid=txnid)


@router.get("/payu/redirect/{txnid}", response_class=HTMLResponse)
async def payu_redirect(txnid: str):
    """Server-side PayU form — phone stays on server, not in JSON API responses."""
    order = store_order_model.get_by_txnid(txnid)
    if not order or order.get("status") != "pending":
        raise HTTPException(status_code=404, detail="Order not found or already processed")

    _ensure_payu()
    amount = _inr_from_paise(int(order["total_paise"]))
    from app.modules.orders.order_schemas import CheckoutLineItem

    raw_items = store_order_model.items_from_json(order.get("items_json") or "[]")
    parsed_items = [CheckoutLineItem(**item) for item in raw_items if isinstance(item, dict)]
    productinfo = _productinfo(parsed_items)

    fields = _build_payu_fields(order, txnid, amount, productinfo)
    return HTMLResponse(_payu_html_form(settings.PAYU_BASE_URL, fields))


@router.get("/payu/config-debug")
async def payu_config_debug():
    return {
        "payu_merchant_key_set": bool(settings.PAYU_MERCHANT_KEY),
        "payu_salt_set": bool(settings.PAYU_SALT),
        "payu_salt_len": len(settings.PAYU_SALT) if settings.PAYU_SALT else 0,
        "payu_base_url": settings.PAYU_BASE_URL,
        "frontend_base_url": settings.FRONTEND_BASE_URL,
    }


@router.post("/payu/return")
async def payu_return(request: Request):
    form = await request.form()
    data = {k: str(form.get(k, "")) for k in form.keys()}

    txnid = data.get("txnid", "")
    payu_status = data.get("status", "")
    received_hash = data.get("hash", "")

    order = store_order_model.get_by_txnid(txnid)
    if not order:
        return RedirectResponse(
            url=f"{settings.FRONTEND_BASE_URL}/checkout/failure?reason=order_not_found",
            status_code=303,
        )

    if settings.PAYU_SALT:
        expected = build_response_hash(
            salt=settings.PAYU_SALT,
            status=payu_status,
            key=data.get("key", settings.PAYU_MERCHANT_KEY),
            txnid=txnid,
            amount=data.get("amount", _inr_from_paise(order["total_paise"])),
            productinfo=data.get("productinfo", ""),
            firstname=data.get("firstname", order["customer_name"].split()[0]),
            email=data.get("email", order["email"]),
            udf1=data.get("udf1", ""),
            udf2=data.get("udf2", ""),
            udf3=data.get("udf3", ""),
            udf4=data.get("udf4", ""),
            udf5=data.get("udf5", ""),
        )
        if not verify_response_hash(expected, received_hash):
            store_order_model.update_status(txnid, "failed", None, "hash_mismatch")
            return RedirectResponse(
                url=(
                    f"{settings.FRONTEND_BASE_URL}/checkout/failure"
                    f"?txnid={urllib.parse.quote(txnid)}&reason=invalid_hash"
                ),
                status_code=303,
            )

    mihpayid = data.get("mihpayid") or None

    if payu_status.lower() == "success":
        store_order_model.update_status(txnid, "paid", mihpayid, payu_status)
        shopify_id = await _sync_order_to_shopify(txnid)
        if shopify_id:
            logger.info("Auto-synced paid order %s to Shopify %s", txnid, shopify_id)
        else:
            logger.warning(
                "Shopify auto-sync missed for %s — success page or POST /orders/%s/sync-shopify will retry",
                txnid,
                txnid,
            )
        return RedirectResponse(
            url=f"{settings.FRONTEND_BASE_URL}/checkout/success?txnid={urllib.parse.quote(txnid)}",
            status_code=303,
        )

    store_order_model.update_status(txnid, "failed", mihpayid, payu_status)
    return RedirectResponse(
        url=f"{settings.FRONTEND_BASE_URL}/checkout/failure?txnid={urllib.parse.quote(txnid)}",
        status_code=303,
    )


@router.get("/orders/{txnid}", response_model=OrderStatusResponse)
async def get_order_status(txnid: str):
    order = store_order_model.get_by_txnid(txnid)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return OrderStatusResponse(
        txnid=order["txnid"],
        status=order["status"],
        amount_inr=order["total_paise"] / 100,
        customer_name=order["customer_name"],
        mihpayid=order.get("payu_mihpayid"),
        shopify_synced=bool((order.get("shopify_order_id") or "").strip()),
    )


@router.post("/orders/{txnid}/sync-shopify")
async def retry_shopify_sync(txnid: str):
    """Retry pushing a paid order to Shopify (after write_orders scope is granted)."""
    order = store_order_model.get_by_txnid(txnid)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.get("status") != "paid":
        raise HTTPException(status_code=400, detail="Only paid orders can be synced to Shopify")
    if order.get("shopify_order_id"):
        return {"txnid": txnid, "shopify_order_id": order["shopify_order_id"], "synced": True}

    try:
        shopify_id = await _sync_order_to_shopify(txnid)
    except Exception as exc:
        logger.error("Shopify sync retry error for %s: %s", txnid, exc)
        raise HTTPException(status_code=502, detail="Shopify sync failed") from exc

    if not shopify_id:
        raise HTTPException(
            status_code=502,
            detail=(
                "Could not create order in Shopify. "
                "Check SHOPIFY_API_KEY/SECRET and write_orders scope, then retry."
            ),
        )
    return {"txnid": txnid, "shopify_order_id": shopify_id, "synced": True}


@router.post("/orders/sync-shopify/pending")
async def sync_all_pending_shopify_orders():
    """Sync all paid orders that are missing shopify_order_id (dev recovery)."""
    pending = store_order_model.list_paid_without_shopify()
    results = []
    for order in pending:
        txnid = order["txnid"]
        shopify_id = await _sync_order_to_shopify(txnid)
        if shopify_id:
            results.append({"txnid": txnid, "shopify_order_id": shopify_id, "ok": True})
        else:
            results.append({"txnid": txnid, "ok": False})
    return {"synced": sum(1 for r in results if r.get("ok")), "results": results}
