from pydantic import BaseModel

class ExtractInfoRequest(BaseModel):
    text: str

class UserMessage(BaseModel):
    userId: str
    message: str

class UserCheckRequest(BaseModel):
    userId: str
    type: str = None  # Optional; used only by check-panditjee and purchase-panditjee


class MatchMakingRequest(BaseModel):
    male_data: str
    female_data: str
    language: str

    