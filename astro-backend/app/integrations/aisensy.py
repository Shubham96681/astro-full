"""AiSensy WhatsApp document-delivery client.

Ports `ReportController.sendDocumentViaAiSensy` from AstroNextAPI. Endpoint,
apiKey, payload shape and campaign usage are preserved verbatim.

Like the Node original, this function NEVER raises: failures are logged and
swallowed so report generation continues even if WhatsApp delivery fails.

NOTE: the apiKey is hardcoded exactly as in the Node source (pre-existing secret
in source). Preserved for parity; recommended follow-up: move to an env var.
"""
import logging
import os
import httpx

logger = logging.getLogger(__name__)

CAMPAIGN_URL = "https://backend.aisensy.com/campaign/t1/api/v2"


def _api_key() -> str:
    key = (os.getenv("AISENSY_API_KEY") or "").strip()
    if not key:
        raise RuntimeError("AISENSY_API_KEY is not configured")
    return key


def _otp_campaign_name() -> str:
    """Campaign that matches the approved WhatsApp OTP template in AiSensy."""
    return (
        os.getenv("AISENSY_OTP_CAMPAIGN")
        or os.getenv("AISENSY_CAMPAIGN_NAME")
        or "OTP Campaign"
    ).strip()


def _otp_copy_code_buttons(otp: str) -> list[dict]:
    """Dynamic URL button param for otp_message copy-code templates."""
    return [
        {
            "type": "button",
            "sub_type": "url",
            "index": "0",
            "parameters": [{"type": "text", "text": otp}],
        }
    ]


async def send_otp(phone_number: str, otp: str) -> None:
    """Send a 4-digit OTP to the user's WhatsApp via AiSensy campaign."""
    campaign_name = _otp_campaign_name()
    payload: dict = {
        "apiKey": _api_key(),
        "campaignName": campaign_name,
        "destination": phone_number,
        "userName": "User",
        "templateParams": [otp],
    }
    if os.getenv("AISENSY_BUTTON_MODE", "").strip().lower() != "none":
        payload["buttons"] = _otp_copy_code_buttons(otp)
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0)) as client:
            response = await client.post(
                CAMPAIGN_URL,
                json=payload,
                headers={"Content-Type": "application/json"},
            )
            body = response.text
            if response.status_code < 200 or response.status_code >= 300:
                raise RuntimeError(f"AiSensy HTTP {response.status_code}: {body}")
            try:
                data = response.json()
            except Exception:
                data = {}
            success = str(data.get("success", "")).lower()
            if success and success not in {"true", "1"}:
                msg = data.get("message") or body or "AiSensy rejected OTP request"
                raise RuntimeError(str(msg))
            logger.info(
                "OTP sent via AiSensy campaign=%s destination=%s buttons=%s response=%s",
                campaign_name,
                phone_number,
                bool(payload.get("buttons")),
                body[:200],
            )
    except Exception as e:
        logger.error("Error sending OTP via AiSensy: %s", e)
        raise


async def _send_campaign(phone_number: str, campaign_name: str, params: list[str], user_name: str = "User") -> None:
    """Internal helper — fire and forget, never raises."""
    payload = {
        "apiKey": _api_key(),
        "campaignName": campaign_name,
        "destination": phone_number,
        "userName": user_name,
        "templateParams": params,
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0)) as client:
            response = await client.post(CAMPAIGN_URL, json=payload, headers={"Content-Type": "application/json"})
            logger.info("[%s] -> %s: %s", campaign_name, phone_number, response.text[:200])
    except Exception as e:
        logger.warning("[%s] -> %s failed: %s", campaign_name, phone_number, e)


async def send_booking_confirmation_user(
    phone: str,
    customer_name: str,
    astrologer_name: str,
    duration_minutes: int,
    amount_inr: float,
    txnid: str,
) -> None:
    """
    Send booking confirmation to the customer.
    AiSensy template params ({{1}}–{{5}}):
      1. customer_name  2. astrologer_name  3. duration  4. amount  5. txnid
    """
    import os
    campaign = os.getenv("AISENSY_BOOKING_USER_CAMPAIGN", "astronext_booking_user")
    await _send_campaign(
        phone_number=f"91{phone}",
        campaign_name=campaign,
        params=[
            customer_name or "there",
            astrologer_name,
            str(duration_minutes),
            f"₹{amount_inr:.0f}",
            txnid,
        ],
        user_name=customer_name or "Customer",
    )


async def send_booking_alert_team(
    phone: str,
    customer_name: str,
    customer_phone: str,
    astrologer_name: str,
    duration_minutes: int,
    amount_inr: float,
    txnid: str,
) -> None:
    """
    Send a booking alert to a team member.
    AiSensy template params ({{1}}–{{6}}):
      1. customer_name  2. customer_phone  3. astrologer_name
      4. duration  5. amount  6. txnid
    """
    import os
    campaign = os.getenv("AISENSY_BOOKING_TEAM_CAMPAIGN", "astronext_booking_team")
    await _send_campaign(
        phone_number=f"91{phone}",
        campaign_name=campaign,
        params=[
            customer_name or "Guest",
            customer_phone,
            astrologer_name,
            str(duration_minutes),
            f"₹{amount_inr:.0f}",
            txnid,
        ],
        user_name="Team",
    )


async def send_enrolment_invoice(
    phone: str,
    customer_name: str,
    invoice_url: str,
    txnid: str,
) -> None:
    """Send enrolment invoice PDF to the astrologer's WhatsApp."""
    campaign = os.getenv("AISENSY_ENROLMENT_INVOICE_CAMPAIGN", "astronext_enrolment_invoice")
    await send_document(
        phone_number=f"91{phone}",
        document_url=invoice_url,
        document_name=f"AstroNext-Invoice-{txnid}.pdf",
        campaign_name=campaign,
    )


async def send_enrolment_confirmation(
    phone: str,
    customer_name: str,
    plan: str,
    amount_inr: float,
    profile_form_url: str,
) -> None:
    """
    Post-payment confirmation with profile-completion link.
    Template params: name, plan, amount, profile_form_url
    """
    campaign = os.getenv("AISENSY_ENROLMENT_CONFIRM_CAMPAIGN", "astronext_enrolment_confirm")
    await _send_campaign(
        phone_number=f"91{phone}",
        campaign_name=campaign,
        params=[
            customer_name or "there",
            plan,
            f"Rs {amount_inr:,.0f}",
            profile_form_url or "https://www.astronext.ai/astrologers/join",
        ],
        user_name=customer_name or "Astrologer",
    )


async def send_document(phone_number, document_url, document_name, campaign_name):
    payload = {
        "apiKey": _api_key(),
        "campaignName": campaign_name,
        "destination": phone_number,
        "userName": "User",
        "templateParams": [],
        "media": {
            "url": document_url,
            "filename": document_name,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0)) as client:
            response = await client.post(
                CAMPAIGN_URL,
                json=payload,
                headers={"Content-Type": "application/json"},
            )
            logger.info("Document message sent: %s", response.text[:200])
    except Exception as e:
        logger.warning("Error sending document via AiSensy: %s", e)
