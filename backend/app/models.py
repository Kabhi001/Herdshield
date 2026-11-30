"""
SQLAlchemy ORM Models for HerdShield.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base


class Animal(Base):
    __tablename__ = "animals"

    id = Column(Integer, primary_key=True, index=True)
    tag_id = Column(String(50), unique=True, nullable=False, index=True)
    name = Column(String(100), default="Unnamed Cattle")
    breed = Column(String(100), nullable=False)
    age_months = Column(Integer, nullable=False)
    gender = Column(String(20), default="Female")
    health_status = Column(String(50), default="Healthy", index=True)
    location = Column(String(150), default="Main Barn A")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    screenings = relationship("ScreeningRecord", back_populates="animal", cascade="all, delete-orphan", order_by="desc(ScreeningRecord.created_at)")


class ScreeningRecord(Base):
    __tablename__ = "screenings"

    id = Column(Integer, primary_key=True, index=True)
    animal_id = Column(Integer, ForeignKey("animals.id", ondelete="CASCADE"), nullable=False, index=True)
    image_path = Column(String(255), nullable=False)
    gradcam_path = Column(String(255), nullable=True)
    raw_score = Column(Float, nullable=True)  # Raw output score from sigmoid [0.0 - 1.0]
    screening_decision = Column(String(50), nullable=False, index=True)
    confidence_category = Column(String(50), default="Uncertain")
    decision_reasoning = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationships
    animal = relationship("Animal", back_populates="screenings")
    vet_reviews = relationship("VetReview", back_populates="screening", cascade="all, delete-orphan", order_by="desc(VetReview.reviewed_at)")


class VetReview(Base):
    __tablename__ = "vet_reviews"

    id = Column(Integer, primary_key=True, index=True)
    screening_id = Column(Integer, ForeignKey("screenings.id", ondelete="CASCADE"), nullable=False, index=True)
    veterinarian_name = Column(String(100), nullable=False)
    license_number = Column(String(50), default="VET-TEMP")
    clinical_decision = Column(String(100), nullable=False, index=True)
    treatment_plan = Column(Text, nullable=True)
    isolation_recommended = Column(Boolean, default=False)
    review_notes = Column(Text, nullable=True)
    reviewed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    screening = relationship("ScreeningRecord", back_populates="vet_reviews")
