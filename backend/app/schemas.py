"""
Pydantic Schemas for Request & Response Validation.
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# ==========================================
# Animal Schemas
# ==========================================

class AnimalBase(BaseModel):
    tag_id: str = Field(..., min_length=2, max_length=50, examples=["COW-201"])
    name: Optional[str] = Field("Unnamed Cattle", max_length=100)
    breed: str = Field(..., min_length=2, max_length=100, examples=["Gir", "Holstein Friesian"])
    age_months: int = Field(..., ge=1, le=360, examples=[24])
    gender: str = Field("Female", examples=["Female", "Male"])
    health_status: str = Field("Healthy", examples=["Healthy", "Under Observation", "Quarantined"])
    location: Optional[str] = Field("Main Barn A", max_length=150)
    notes: Optional[str] = None


class AnimalCreate(AnimalBase):
    pass


class AnimalUpdate(BaseModel):
    name: Optional[str] = None
    breed: Optional[str] = None
    age_months: Optional[int] = None
    gender: Optional[str] = None
    health_status: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None


class AnimalOut(AnimalBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Veterinary Review Schemas
# ==========================================

class VetReviewBase(BaseModel):
    veterinarian_name: str = Field(..., min_length=2, max_length=100, examples=["Dr. S. Nair, MVSc"])
    license_number: Optional[str] = Field("VET-STATE-1234", max_length=50)
    clinical_decision: str = Field(
        ...,
        examples=["Confirmed LSD", "Confirmed Normal", "Inconclusive - PCR Required", "Other Dermatitis"]
    )
    treatment_plan: Optional[str] = Field(None, examples=["Antibiotic coverage, anti-inflammatory, isolated pen"])
    isolation_recommended: bool = False
    review_notes: Optional[str] = None


class VetReviewCreate(VetReviewBase):
    screening_id: int


class VetReviewOut(VetReviewBase):
    id: int
    screening_id: int
    reviewed_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Screening Schemas
# ==========================================

class ScreeningBase(BaseModel):
    animal_id: int
    image_path: str
    gradcam_path: Optional[str] = None
    raw_score: Optional[float] = None
    screening_decision: str
    confidence_category: str = "Uncertain"
    decision_reasoning: Optional[str] = None


class ScreeningOut(ScreeningBase):
    id: int
    created_at: datetime
    animal_tag: Optional[str] = None
    animal_name: Optional[str] = None
    original_image_url: Optional[str] = None
    gradcam_image_url: Optional[str] = None
    vet_reviews: List[VetReviewOut] = []

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# Prediction / AI Response Schema
# ==========================================

class PredictResponse(BaseModel):
    model_ready: bool
    raw_score: Optional[float] = None
    screening_decision: str
    confidence_category: str
    decision_reasoning: str
    recommendation: str
    original_image_url: str
    gradcam_image_url: Optional[str] = None
    screening_id: Optional[int] = None
    animal_id: int
    animal_tag: str
    disclaimer: str


class HealthStatusResponse(BaseModel):
    status: str
    database_connected: bool
    model_ready: bool
    model_path: str
    thresholds: dict
    disclaimer: str
