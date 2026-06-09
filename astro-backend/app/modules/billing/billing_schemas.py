from pydantic import BaseModel


class ConsultationInitRequest(BaseModel):
    astrologer_id: str
    astrologer_name: str
    astrologer_slug: str
    price_per_minute: float
    duration_minutes: int = 30
    # user info — provided by frontend (logged-in or phone-only)
    user_id: str
    phone: str
    email: str = ""
    customer_name: str = ""


class PayuFormField(BaseModel):
    name: str
    value: str


class ConsultationInitResponse(BaseModel):
    txnid: str
    payu_action: str
    payu_fields: list[PayuFormField]


class ConsultationStatusResponse(BaseModel):
    txnid: str
    status: str
    amount_inr: float
    astrologer_name: str
    customer_name: str
    duration_minutes: int
    mihpayid: str | None = None
