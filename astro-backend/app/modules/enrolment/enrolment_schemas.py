from pydantic import BaseModel, Field

from app.modules.billing.billing_schemas import PayuFormField


class EnrolmentPlanResponse(BaseModel):
    key: str
    label: str
    base_amount_inr: float
    gst_rate: float
    gst_amount_inr: float
    total_amount_inr: float
    select_label: str


class EnrolmentPlansResponse(BaseModel):
    plans: list[EnrolmentPlanResponse]


class EnrolmentInitRequest(BaseModel):
    name: str
    phone: str
    email: str
    role: str = "Astrologer"
    experience: str = ""
    city: str = ""
    plan: str = "Silver — ₹3,999/yr"
    referred_by: str = ""


class EnrolmentInitResponse(BaseModel):
    txnid: str
    payu_action: str
    payu_fields: list[PayuFormField]


class EnrolmentStatusResponse(BaseModel):
    txnid: str
    status: str
    amount_inr: float
    name: str
    phone: str
    email: str
    role: str
    plan: str
    mihpayid: str | None = None
    profile_form_url: str = ""
    invoice_url: str = ""
