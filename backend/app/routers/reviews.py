"""
Veterinary Reviews & Clinical Audit Router.
Handles referral workflows, case triage queues, and clinical confirmations.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from ..database import get_db
from ..models import ScreeningRecord, VetReview, Animal
from ..schemas import VetReviewCreate, VetReviewOut, ScreeningOut

router = APIRouter(prefix="/api/reviews", tags=["Veterinary Review Portal"])


@router.get("/referred", response_model=List[ScreeningOut])
def get_referred_cases_queue(
    include_reviewed: bool = Query(False, description="Whether to include cases that already have reviews"),
    db: Session = Depends(get_db)
):
    """
    Returns the triage queue of screening cases flagged as either:
    - 'Referred to Veterinarian' (uncertainty zone)
    - 'LSD Suspected' (urgent high suspicion)
    """
    query = (
        db.query(ScreeningRecord)
        .filter(ScreeningRecord.screening_decision.in_(["Referred to Veterinarian", "LSD Suspected"]))
        .order_by(desc(ScreeningRecord.created_at))
    )

    screenings = query.all()
    results = []
    for s in screenings:
        # Check if already reviewed
        has_review = len(s.vet_reviews) > 0
        if not include_reviewed and has_review:
            continue

        animal = s.animal
        reviews_out = [
            VetReviewOut(
                id=r.id,
                screening_id=r.screening_id,
                veterinarian_name=r.veterinarian_name,
                license_number=r.license_number,
                clinical_decision=r.clinical_decision,
                treatment_plan=r.treatment_plan,
                isolation_recommended=r.isolation_recommended,
                review_notes=r.review_notes,
                reviewed_at=r.reviewed_at
            ) for r in s.vet_reviews
        ]

        results.append(
            ScreeningOut(
                id=s.id,
                animal_id=s.animal_id,
                animal_tag=animal.tag_id if animal else "UNKNOWN",
                animal_name=animal.name if animal else "Unknown",
                image_path=s.image_path,
                gradcam_path=s.gradcam_path,
                original_image_url=f"/uploads/originals/{s.image_path}",
                gradcam_image_url=f"/uploads/gradcam/{s.gradcam_path}" if s.gradcam_path else None,
                raw_score=s.raw_score,
                screening_decision=s.screening_decision,
                confidence_category=s.confidence_category,
                decision_reasoning=s.decision_reasoning,
                created_at=s.created_at,
                vet_reviews=reviews_out
            )
        )
    return results


@router.post("", response_model=VetReviewOut, status_code=status.HTTP_201_CREATED)
def submit_veterinary_review(review_in: VetReviewCreate, db: Session = Depends(get_db)):
    """
    Submits a licensed veterinarian's clinical diagnosis, treatment plan,
    and updates the animal's herd health status accordingly.
    """
    screening = db.query(ScreeningRecord).filter(ScreeningRecord.id == review_in.screening_id).first()
    if not screening:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Screening record #{review_in.screening_id} does not exist."
        )

    review = VetReview(
        screening_id=screening.id,
        veterinarian_name=review_in.veterinarian_name,
        license_number=review_in.license_number or "VET-LIC-REG",
        clinical_decision=review_in.clinical_decision,
        treatment_plan=review_in.treatment_plan,
        isolation_recommended=review_in.isolation_recommended,
        review_notes=review_in.review_notes
    )
    db.add(review)

    # Automatically update cattle health status based on clinical confirmation
    animal = screening.animal
    if animal:
        if review_in.clinical_decision == "Confirmed LSD":
            animal.health_status = "Quarantined"
        elif review_in.clinical_decision == "Confirmed Normal":
            animal.health_status = "Healthy"
        elif review_in.clinical_decision in ["Inconclusive - PCR Required", "Other Dermatitis"]:
            animal.health_status = "Under Observation"

    db.commit()
    db.refresh(review)
    return review
