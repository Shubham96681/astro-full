"""Founding-astrologer enrolment PayU routes — /api/v1/payments/enrolment"""
import logging
import secrets
import urllib.parse

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, RedirectResponse

from app.core.config import settings
from app.integrations.aisensy import send_enrolment_confirmation, send_enrolment_invoice
from app.modules.enrolment import enrolment_store
from app.modules.enrolment.enrolment_schemas import (
    EnrolmentInitRequest,
    EnrolmentInitResponse,
    EnrolmentPlansResponse,
    EnrolmentPlanResponse,
    EnrolmentStatusResponse,
)
from app.modules.billing.billing_schemas import PayuFormField
from app.services.enrolment_invoice import save_invoice
from app.services.payu import build_request_hash, build_response_hash, verify_response_hash

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/payments/enrolment", tags=["Enrolment Payments"])

FRONTEND_BASE = settings.FRONTEND_BASE_URL


def _make_txnid() -> str:
    return f"ENRL{secrets.token_hex(8).upper()}"[:25]


def _ensure_payu() -> None:
    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise HTTPException(503, "PayU not configured — set PAYU_MERCHANT_KEY and PAYU_SALT in .env")


def _invoice_public_url(txnid: str) -> str:
    return f"{settings.BACKEND_BASE_URL}/api/v1/payments/enrolment/invoice/{urllib.parse.quote(txnid)}"


@router.get("/plans", response_model=EnrolmentPlansResponse)
async def list_enrolment_plans():
    return EnrolmentPlansResponse(
        plans=[EnrolmentPlanResponse(**plan) for plan in enrolment_store.list_enrolment_plans()]
    )


@router.post("/init", response_model=EnrolmentInitResponse)
async def init_enrolment_payment(body: EnrolmentInitRequest):
    _ensure_payu()

    phone = enrolment_store.normalize_phone(body.phone)
    if len(phone) != 10:
        raise HTTPException(400, "Enter a valid 10-digit WhatsApp number")

    email = body.email.strip()
    if not email or "@" not in email:
        raise HTTPException(400, "Enter a valid email address")

    name = body.name.strip()
    if not name:
        raise HTTPException(400, "Enter your full name")

    txnid = _make_txnid()
    base_inr = enrolment_store.plan_base_amount_inr(body.plan)
    gst_inr = enrolment_store.plan_gst_inr(body.plan)
    amount_inr = enrolment_store.plan_amount_inr(body.plan)
    amount = f"{amount_inr:.2f}"
    firstname = name.split()[0][:60]
    productinfo = f"Founding Astrologer — {body.plan}"[:100]

    enrolment_store.create_enrolment({
        "txnid": txnid,
        "name": name,
        "phone": phone,
        "email": email,
        "role": body.role.strip() or "Astrologer",
        "experience": body.experience.strip(),
        "city": body.city.strip(),
        "plan": body.plan.strip(),
        "referred_by": body.referred_by.strip(),
        "base_amount_inr": base_inr,
        "gst_inr": gst_inr,
        "amount_inr": amount_inr,
        "status": "pending",
        "mihpayid": None,
        "paid_at": None,
    })

    request_hash = build_request_hash(
        key=settings.PAYU_MERCHANT_KEY,
        txnid=txnid,
        amount=amount,
        productinfo=productinfo,
        firstname=firstname,
        email=email,
        salt=settings.PAYU_SALT,
        udf1=phone,
        udf2=body.role.strip()[:50],
    )

    return_url = f"{settings.BACKEND_BASE_URL}/api/v1/payments/enrolment/return"

    fields = [
        PayuFormField(name="key", value=settings.PAYU_MERCHANT_KEY),
        PayuFormField(name="txnid", value=txnid),
        PayuFormField(name="amount", value=amount),
        PayuFormField(name="productinfo", value=productinfo),
        PayuFormField(name="firstname", value=firstname),
        PayuFormField(name="email", value=email),
        PayuFormField(name="phone", value=phone),
        PayuFormField(name="surl", value=return_url),
        PayuFormField(name="furl", value=return_url),
        PayuFormField(name="hash", value=request_hash),
        PayuFormField(name="service_provider", value="payu_paisa"),
        PayuFormField(name="udf1", value=phone),
        PayuFormField(name="udf2", value=body.role.strip()[:50]),
    ]

    return EnrolmentInitResponse(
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

    row = enrolment_store.get_by_txnid(txnid)
    if not row:
        return RedirectResponse(
            url=f"{FRONTEND_BASE}/astrologers/join/failure?reason=not_found",
            status_code=303,
        )

    if settings.PAYU_SALT:
        amount = f"{row['amount_inr']:.2f}"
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
            enrolment_store.update_status(txnid, "failed", None, "hash_mismatch")
            return RedirectResponse(
                url=f"{FRONTEND_BASE}/astrologers/join/failure?txnid={urllib.parse.quote(txnid)}&reason=invalid_hash",
                status_code=303,
            )

    mihpayid = data.get("mihpayid") or None

    if payu_status.lower() == "success":
        row = enrolment_store.update_status(txnid, "paid", mihpayid, payu_status) or row
        try:
            save_invoice(row)
            enrolment_store.append_to_csv(row)
        except Exception as exc:
            logger.error("Enrolment post-payment save failed for %s: %s", txnid, exc)

        try:
            invoice_url = _invoice_public_url(txnid)
            await send_enrolment_invoice(
                phone=row["phone"],
                customer_name=row["name"],
                invoice_url=invoice_url,
                txnid=txnid,
            )
            await send_enrolment_confirmation(
                phone=row["phone"],
                customer_name=row["name"],
                plan=row["plan"],
                amount_inr=row["amount_inr"],
                profile_form_url=settings.ASTROLOGER_PROFILE_FORM_URL,
            )
        except Exception as exc:
            logger.warning("Enrolment WhatsApp notification failed: %s", exc)

        return RedirectResponse(
            url=f"{FRONTEND_BASE}/astrologers/join/success?txnid={urllib.parse.quote(txnid)}",
            status_code=303,
        )

    enrolment_store.update_status(txnid, "failed", mihpayid, payu_status)
    return RedirectResponse(
        url=f"{FRONTEND_BASE}/astrologers/join/failure?txnid={urllib.parse.quote(txnid)}",
        status_code=303,
    )


@router.get("/status/{txnid}", response_model=EnrolmentStatusResponse)
async def get_status(txnid: str):
    row = enrolment_store.get_by_txnid(txnid)
    if not row:
        raise HTTPException(404, "Enrolment not found")
    return EnrolmentStatusResponse(
        txnid=row["txnid"],
        status=row["status"],
        amount_inr=row["amount_inr"],
        name=row["name"],
        phone=row["phone"],
        email=row["email"],
        role=row["role"],
        plan=row["plan"],
        mihpayid=row.get("mihpayid"),
        profile_form_url=settings.ASTROLOGER_PROFILE_FORM_URL,
        invoice_url=_invoice_public_url(txnid) if row.get("status") == "paid" else "",
    )


@router.get("/invoice/{txnid}")
async def download_invoice(txnid: str):
    row = enrolment_store.get_by_txnid(txnid)
    if not row or row.get("status") != "paid":
        raise HTTPException(404, "Invoice not found")

    path = enrolment_store.invoice_path(txnid)
    if not path.exists():
        save_invoice(row)

    return FileResponse(
        path,
        media_type="application/pdf",
        filename=f"astronext-invoice-{txnid}.pdf",
    )
