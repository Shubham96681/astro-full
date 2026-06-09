"""Consultation payment routes — /api/v1/payments/consultation"""
import logging
import secrets
import urllib.parse

from fastapi import APIRouter, HTTPException
from fastapi.responses import RedirectResponse

from app.core.config import settings
from app.modules.billing import billing_model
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


def _amount_str(price_per_minute: float, duration_minutes: int) -> str:
    total = price_per_minute * duration_minutes
    return f"{total:.2f}"


def _ensure_payu() -> None:
    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise HTTPException(503, "PayU not configured — set PAYU_MERCHANT_KEY and PAYU_SALT in .env")


@router.post("/init", response_model=ConsultationInitResponse)
async def init_consultation_payment(body: ConsultationInitRequest):
    _ensure_payu()

    txnid = _make_txnid()
    amount = _amount_str(body.price_per_minute, body.duration_minutes)
    amount_paise = int(round(body.price_per_minute * body.duration_minutes * 100))
    email = body.email.strip() or f"{body.phone}@astronext.local"
    firstname = (body.customer_name.strip().split()[0] if body.customer_name.strip() else "User")[:60]
    productinfo = f"Consultation with {body.astrologer_name}"[:100]

    billing_model.create_billing({
        "txnid": txnid,
        "user_id": body.user_id,
        "astrologer_id": body.astrologer_id,
        "astrologer_name": body.astrologer_name,
        "astrologer_slug": body.astrologer_slug,
        "price_per_minute": body.price_per_minute,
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
