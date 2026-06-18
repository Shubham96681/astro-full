"""Generate a simple PDF invoice for founding-astrologer enrolment."""
from datetime import datetime, timezone

import fitz

from app.modules.enrolment import enrolment_store


def _format_date(iso: str | None) -> str:
    if not iso:
        return datetime.now(timezone.utc).strftime("%d %b %Y")
    try:
        return datetime.fromisoformat(iso).strftime("%d %b %Y")
    except ValueError:
        return iso


def generate_invoice_pdf(enrolment: dict) -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)

    y = 56
    lines: list[tuple[str, float]] = [
        ("AstroNext.ai", 22),
        ("Founding Astrologer — Payment Invoice", 13),
        ("", 10),
        (f"Invoice ref: {enrolment.get('txnid', '')}", 11),
        (f"Date: {_format_date(enrolment.get('paid_at'))}", 11),
        (f"PayU ref: {enrolment.get('mihpayid') or '—'}", 11),
        ("", 10),
        ("Bill to", 12),
        (enrolment.get("name") or "—", 11),
        (f"+91 {enrolment.get('phone', '')}", 11),
        (enrolment.get("email") or "—", 11),
        (f"{enrolment.get('city') or ''}".strip() or "—", 11),
        ("", 10),
        (f"Plan: {enrolment.get('plan', '')}", 11),
        (f"Practises as: {enrolment.get('role', '')}", 11),
        (f"Experience: {enrolment.get('experience') or '—'}", 11),
        (f"Referred by: {enrolment.get('referred_by') or '—'}", 11),
        ("", 10),
        (f"Plan fee: Rs {enrolment.get('base_amount_inr', enrolment.get('amount_inr', 0)):,.0f}", 11),
        (f"GST (18%): Rs {enrolment.get('gst_inr', 0):,.0f}", 11),
        (f"Amount paid: Rs {enrolment.get('amount_inr', 0):,.0f}", 13),
        ("", 10),
        ("Thank you for joining AstroNext as a Founding Astrologer.", 11),
        ("Complete your profile using the link sent on WhatsApp.", 11),
    ]

    for text, size in lines:
        if text:
            page.insert_text((50, y), text, fontsize=size, fontname="helv")
        y += size + 8

    return doc.tobytes()


def save_invoice(enrolment: dict) -> str:
    pdf_bytes = generate_invoice_pdf(enrolment)
    path = enrolment_store.invoice_path(enrolment["txnid"])
    path.write_bytes(pdf_bytes)
    return str(path)
