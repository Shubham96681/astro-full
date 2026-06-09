from pydantic import BaseModel


class SendOtpRequest(BaseModel):
    mobile: str  # 10-digit Indian mobile, no country code


class VerifyOtpRequest(BaseModel):
    mobile: str
    otp: str


class GoogleAuthRequest(BaseModel):
    id_token: str  # Firebase ID token from frontend


class PhoneLookupRequest(BaseModel):
    phone: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict
