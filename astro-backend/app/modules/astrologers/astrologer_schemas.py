"""Pydantic DTOs for the Astrologer module."""
from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class SpecialityItem(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)


class CreateAstrologerRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    display_name: str = Field(..., min_length=1, max_length=200)
    gender: str = Field(..., pattern="^(male|female|other)$")
    languages: List[str] = Field(..., min_length=1)
    expertise: List[str] = Field(..., min_length=1)
    experience_years: int = Field(..., ge=0, le=100)
    bio: str = Field(..., min_length=1)
    title: Optional[str] = Field(None, max_length=300)
    tagline: Optional[str] = Field(None, max_length=500)
    primary_expertise: Optional[str] = Field(None, max_length=200)
    specialities: List[SpecialityItem] = Field(default_factory=list)
    profile_image: Optional[str] = None
    cover_image: Optional[str] = None
    rating: float = Field(default=0.0, ge=0, le=5)
    total_reviews: int = Field(default=0, ge=0)
    consultation_count: int = Field(default=0, ge=0)
    price_per_minute: float = Field(..., ge=0)
    session_prices: Optional[Dict[str, float]] = Field(
        None,
        description='Fixed INR prices keyed by duration minutes, e.g. {"15": 550, "30": 1100}',
    )
    consultation_price: Optional[float] = Field(None, ge=0)
    currency: str = Field(default="INR", max_length=10)
    consultation_duration_min: Optional[int] = Field(None, ge=0, le=600)
    consultation_duration_max: Optional[int] = Field(None, ge=0, le=600)
    consultation_type: Optional[str] = Field(
        None, pattern="^(personal|chat|call|video)$"
    )
    is_live: bool = False
    country: str = Field(default="India")
    state: Optional[str] = None
    city: Optional[str] = None
    status: str = Field(default="approved", pattern="^(pending|approved|rejected|suspended)$")
    is_verified: bool = False
    is_active: bool = True


class UpdateAstrologerRequest(BaseModel):
    """Partial update — only sent fields are changed. id, slug, created_at are immutable."""

    name: Optional[str] = Field(None, min_length=1, max_length=200)
    display_name: Optional[str] = Field(None, min_length=1, max_length=200)
    gender: Optional[str] = Field(None, pattern="^(male|female|other)$")
    languages: Optional[List[str]] = Field(None, min_length=1)
    expertise: Optional[List[str]] = Field(None, min_length=1)
    experience_years: Optional[int] = Field(None, ge=0, le=100)
    bio: Optional[str] = Field(None, min_length=1)
    title: Optional[str] = Field(None, max_length=300)
    tagline: Optional[str] = Field(None, max_length=500)
    primary_expertise: Optional[str] = Field(None, max_length=200)
    specialities: Optional[List[SpecialityItem]] = None
    profile_image: Optional[str] = None
    cover_image: Optional[str] = None
    rating: Optional[float] = Field(None, ge=0, le=5)
    total_reviews: Optional[int] = Field(None, ge=0)
    consultation_count: Optional[int] = Field(None, ge=0)
    price_per_minute: Optional[float] = Field(None, ge=0)
    session_prices: Optional[Dict[str, float]] = Field(
        None,
        description='Fixed INR prices keyed by duration minutes, e.g. {"15": 550, "30": 1100}',
    )
    consultation_price: Optional[float] = Field(None, ge=0)
    currency: Optional[str] = Field(None, max_length=10)
    consultation_duration_min: Optional[int] = Field(None, ge=0, le=600)
    consultation_duration_max: Optional[int] = Field(None, ge=0, le=600)
    consultation_type: Optional[str] = Field(
        None, pattern="^(personal|chat|call|video)$"
    )
    is_live: Optional[bool] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    status: Optional[str] = Field(
        None, pattern="^(pending|approved|rejected|suspended)$"
    )
    is_verified: Optional[bool] = None
    is_active: Optional[bool] = None


class AstrologerResponse(BaseModel):
    id: str
    slug: str
    name: str
    display_name: str
    gender: str
    languages: List[str]
    expertise: List[str]
    experience_years: int
    bio: str
    title: Optional[str] = None
    tagline: Optional[str] = None
    primary_expertise: Optional[str] = None
    specialities: List[SpecialityItem] = Field(default_factory=list)
    profile_image: Optional[str] = None
    cover_image: Optional[str] = None
    rating: float = 0.0
    total_reviews: int = 0
    consultation_count: int = 0
    price_per_minute: float
    session_prices: Dict[str, float] = Field(default_factory=dict)
    consultation_price: Optional[float] = None
    currency: str = "INR"
    consultation_duration_min: Optional[int] = None
    consultation_duration_max: Optional[int] = None
    consultation_type: Optional[str] = None
    is_live: bool = False
    country: str
    state: Optional[str] = None
    city: Optional[str] = None
    status: str
    is_verified: bool
    is_active: bool
    created_at: str
    updated_at: str


class PaginatedAstrologerResponse(BaseModel):
    total: int
    page: int
    size: int
    pages: int
    data: List[AstrologerResponse]


class SearchAstrologerResponse(BaseModel):
    total: int
    page: int
    size: int
    query: str
    data: List[AstrologerResponse]
