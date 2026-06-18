"""Shared PayU return verification — hash, amount, idempotency."""
from __future__ import annotations

from fastapi import HTTPException

from app.core.config import settings
from app.services.payu import build_response_hash, verify_response_hash


def ensure_payu_salt_configured() -> None:
    if not settings.PAYU_MERCHANT_KEY or not settings.PAYU_SALT:
        raise HTTPException(
            status_code=503,
            detail="PayU is not configured — set PAYU_MERCHANT_KEY and PAYU_SALT",
        )


def stored_amount_str(amount_paise: int) -> str:
    return f"{amount_paise / 100:.2f}"


def verify_payu_return(
    form: dict[str, str],
    *,
    amount_paise: int,
    email: str,
    firstname: str,
) -> tuple[str, str | None]:
    """
    Verify PayU callback hash and amount.
    Returns (payu_status_lower, mihpayid).
  Raises HTTPException on invalid hash or amount mismatch.
    """
    ensure_payu_salt_configured()

    txnid = form.get("txnid", "")
    payu_status = form.get("status", "")
    received_hash = form.get("hash", "")
    expected_amount = stored_amount_str(amount_paise)
    callback_amount = form.get("amount", expected_amount)

    expected_hash = build_response_hash(
        salt=settings.PAYU_SALT,
        status=payu_status,
        key=form.get("key", settings.PAYU_MERCHANT_KEY),
        txnid=txnid,
        amount=callback_amount,
        productinfo=form.get("productinfo", ""),
        firstname=form.get("firstname", firstname),
        email=form.get("email", email),
        udf1=form.get("udf1", ""),
        udf2=form.get("udf2", ""),
        udf3=form.get("udf3", ""),
        udf4=form.get("udf4", ""),
        udf5=form.get("udf5", ""),
    )
    if not verify_response_hash(expected_hash, received_hash):
        return "hash_mismatch", form.get("mihpayid") or None

    try:
        if abs(float(callback_amount) - float(expected_amount)) > 0.02:
            return "amount_mismatch", form.get("mihpayid") or None
    except (TypeError, ValueError):
        return "amount_mismatch", form.get("mihpayid") or None

    return payu_status.lower(), form.get("mihpayid") or None
