"""Consultation payment routes — /api/v1/payments/consultation"""
import logging
import secrets
import urllib.parse

from fastapi import APIRouter, HTTPException
from fastapi.responses import RedirectResponse

from app.core.config import settings
from app.modules.astrologers.astrologer_service import astrologer_service
from app.modules.astrologers.canonical_session_prices import lookup_canonical_session_prices
from app.modules.astrologers.pricing import enrich_session_prices, session_price_for_duration
from app.modules.billing import billing_model
from app.modules.billing.consultation_gst import consultation_gst_inr, consultation_total_inr
from app.modules.billing.billing_schemas import (
    ConsultationInitRequest,
    ConsultationInitResponse,
    ConsultationStatusResponse,
    PayuFormField,
)
from app.services.payu import build_request_hash, build_response_hash, verify_response_hash
from fastapi import Request

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/payments/consultation", tags=["Consultation Payments"])


async def _send_booking_notifications(billing_row: dict, txnid: str) -> None:
    """Send WhatsApp confirmations to the user and every team alert number."""
    from app.integrations.aisensy import send_booking_confirmation_user, send_booking_alert_team

    phone = billing_row.get("phone") or ""
    customer_name = billing_row.get("customer_name") or "Customer"
    astrologer_name = billing_row.get("astrologer_name") or ""
    duration = billing_row.get("duration_minutes") or 30
    amount_inr = (billing_row.get("amount_paise") or 0) / 100

    # 1. Confirm to the customer
    if phone and len(phone) == 10:
        await send_booking_confirmation_user(
            phone=phone,
            customer_name=customer_name,
            astrologer_name=astrologer_name,
            duration_minutes=duration,
            amount_inr=amount_inr,
            txnid=txnid,
        )

    # 2. Alert every team number
    alert_numbers = [
        n.strip() for n in settings.BOOKING_ALERT_NUMBERS.split(",")
        if n.strip() and len(n.strip()) == 10
    ]
    for team_phone in alert_numbers:
        await send_booking_alert_team(
            phone=team_phone,
            customer_name=customer_name,
            customer_phone=phone,
            astrologer_name=astrologer_name,
            duration_minutes=duration,
            amount_inr=amount_inr,
            txnid=txnid,
        )

FRONTEND_BASE = settings.FRONTEND_BASE_URL


def _make_txnid() -> str:
    return f"CONS{secrets.token_hex(8).upper()}"[:25]


def _amount_str(total_inr: float) -> str:
    return f"{total_inr:.2f}"


def _expected_from_canonical(slug: str, name: str, duration_minutes: int) -> float | None:
    session_prices = lookup_canonical_session_prices(slug, name)
    if not session_prices:
        return None
    return session_price_for_duration(session_prices, duration_minutes)


async def _resolve_consultation_amount(body: ConsultationInitRequest) -> tuple[float, float]:
    """Return (base_inr, price_per_minute) validated against stored or canonical pricing."""
    client_total = body.price_per_minute * body.duration_minutes
    expected: float | None = None

    try:
        astro = await astrologer_service.get_by_id(body.astrologer_id)
        if astro is not None:
            session_prices = enrich_session_prices(astro.model_dump())
            expected = session_price_for_duration(session_prices, body.duration_minutes)
    except Exception as exc:
        logger.warning(
            "Astrologer lookup failed for %s — using canonical pricing: %s",
            body.astrologer_id,
            exc,
        )

    if expected is None:
        expected = _expected_from_canonical(
            body.astrologer_slug,
            body.astrologer_name,
            body.duration_minutes,
        )

    if expected is None:
        return client_total, body.price_per_minute

    if abs(expected - client_total) > 0.5:
        raise HTTPException(
            400,
            f"Price mismatch for {body.duration_minutes} min consultation (expected ₹{expected:.0f})",
        )

    ppm = expected / body.duration_minutes if body.duration_minutes else body.price_per_minute
    return expected, ppm


def _ensure_payu() -> None:
    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise HTTPException(503, "PayU not configured — set PAYU_MERCHANT_KEY and PAYU_SALT in .env")


@router.post("/init", response_model=ConsultationInitResponse)
async def init_consultation_payment(body: ConsultationInitRequest):
    _ensure_payu()

    txnid = _make_txnid()
    base_inr, price_per_minute = await _resolve_consultation_amount(body)
    gst_inr = consultation_gst_inr(base_inr)
    total_inr = consultation_total_inr(base_inr)
    amount = _amount_str(total_inr)
    amount_paise = int(round(total_inr * 100))
    email = body.email.strip() or f"{body.phone}@astronext.local"
    firstname = (body.customer_name.strip().split()[0] if body.customer_name.strip() else "User")[:60]
    productinfo = f"Consultation with {body.astrologer_name}"[:100]

    billing_model.create_billing({
        "txnid": txnid,
        "user_id": body.user_id,
        "astrologer_id": body.astrologer_id,
        "astrologer_name": body.astrologer_name,
        "astrologer_slug": body.astrologer_slug,
        "price_per_minute": price_per_minute,
        "duration_minutes": body.duration_minutes,
        "amount_paise": amount_paise,
        "phone": body.phone,
        "email": email,
        "customer_name": body.customer_name or firstname,
    })

    request_hash = build_request_hash(
        key=settings.PAYU_MERCHANT_KEY,
        txnid=txnid,
        amount=amount,
        productinfo=productinfo,
        firstname=firstname,
        email=email,
        salt=settings.PAYU_SALT,
        udf1=body.user_id,
        udf2=body.astrologer_id,
    )

    return_url = f"{settings.BACKEND_BASE_URL}/api/v1/payments/consultation/return"
    success_url = return_url
    failure_url = return_url

    fields = [
        PayuFormField(name="key",              value=settings.PAYU_MERCHANT_KEY),
        PayuFormField(name="txnid",            value=txnid),
        PayuFormField(name="amount",           value=amount),
        PayuFormField(name="productinfo",      value=productinfo),
        PayuFormField(name="firstname",        value=firstname),
        PayuFormField(name="email",            value=email),
        PayuFormField(name="phone",            value=body.phone),
        PayuFormField(name="surl",             value=success_url),
        PayuFormField(name="furl",             value=failure_url),
        PayuFormField(name="hash",             value=request_hash),
        PayuFormField(name="service_provider", value="payu_paisa"),
        PayuFormField(name="udf1",             value=body.user_id),
        PayuFormField(name="udf2",             value=body.astrologer_id),
    ]

    return ConsultationInitResponse(
        txnid=txnid,
        payu_action=settings.PAYU_BASE_URL,
        payu_fields=fields,
    )


@router.post("/return")
async def payu_return(request: Request):
    form = await request.form()
    data = {k: str(form.get(k, "")) for k in form.keys()}

    txnid = data.get("txnid", "")
    payu_status = data.get("status", "")
    received_hash = data.get("hash", "")

    row = billing_model.get_by_txnid(txnid)
    if not row:
        return RedirectResponse(
            url=f"{FRONTEND_BASE}/astrologers/booking/failure?reason=not_found",
            status_code=303,
        )

    if settings.PAYU_SALT:
        amount = f"{row['amount_paise'] / 100:.2f}"
        expected = build_response_hash(
            salt=settings.PAYU_SALT,
            status=payu_status,
            key=data.get("key", settings.PAYU_MERCHANT_KEY),
            txnid=txnid,
            amount=data.get("amount", amount),
            productinfo=data.get("productinfo", ""),
            firstname=data.get("firstname", ""),
            email=data.get("email", row.get("email", "")),
            udf1=data.get("udf1", ""),
            udf2=data.get("udf2", ""),
        )
        if not verify_response_hash(expected, received_hash):
            billing_model.update_status(txnid, "failed", None, "hash_mismatch")
            return RedirectResponse(
                url=f"{FRONTEND_BASE}/astrologers/booking/failure?txnid={urllib.parse.quote(txnid)}&reason=invalid_hash",
                status_code=303,
            )

    mihpayid = data.get("mihpayid") or None

    if payu_status.lower() == "success":
        billing_model.update_status(txnid, "paid", mihpayid, payu_status)
        # Fire WhatsApp notifications (non-blocking — failures don't affect redirect)
        try:
            await _send_booking_notifications(row, txnid)
        except Exception as exc:
            logger.warning("Booking notification failed: %s", exc)
        return RedirectResponse(
            url=f"{FRONTEND_BASE}/astrologers/booking/success?txnid={urllib.parse.quote(txnid)}",
            status_code=303,
        )

    billing_model.update_status(txnid, "failed", mihpayid, payu_status)
    return RedirectResponse(
        url=f"{FRONTEND_BASE}/astrologers/booking/failure?txnid={urllib.parse.quote(txnid)}",
        status_code=303,
    )


@router.get("/status/{txnid}", response_model=ConsultationStatusResponse)
async def get_status(txnid: str):
    row = billing_model.get_by_txnid(txnid)
    if not row:
        raise HTTPException(404, "Booking not found")
    return ConsultationStatusResponse(
        txnid=row["txnid"],
        status=row["status"],
        amount_inr=row["amount_paise"] / 100,
        astrologer_name=row.get("astrologer_name") or "",
        customer_name=row.get("customer_name") or "",
        duration_minutes=row.get("duration_minutes") or 30,
        mihpayid=row.get("payu_mihpayid"),
    )
