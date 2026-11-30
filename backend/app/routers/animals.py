"""
Animal Registry & Health Passport Management Router.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from ..database import get_db
from ..models import Animal, ScreeningRecord
from ..schemas import AnimalCreate, AnimalOut, AnimalUpdate, ScreeningOut, VetReviewOut

router = APIRouter(prefix="/api/animals", tags=["Animals Registry"])


@router.get("", response_model=List[AnimalOut])
def list_animals(
    search: Optional[str] = Query(None, description="Search by Tag ID, Name or Breed"),
    status: Optional[str] = Query(None, description="Filter by health status"),
    db: Session = Depends(get_db)
):
    """Lists registered cattle profiles with optional search and status filtering."""
    query = db.query(Animal)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Animal.tag_id.ilike(pattern),
                Animal.name.ilike(pattern),
                Animal.breed.ilike(pattern)
            )
        )
    if status:
        query = query.filter(Animal.health_status == status)

    return query.order_by(Animal.tag_id.asc()).all()


@router.post("", response_model=AnimalOut, status_code=status.HTTP_201_CREATED)
def register_animal(animal_in: AnimalCreate, db: Session = Depends(get_db)):
    """Registers a new cattle profile / digital health passport."""
    existing = db.query(Animal).filter(Animal.tag_id == animal_in.tag_id.strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"An animal with Tag ID '{animal_in.tag_id}' is already registered."
        )

    animal = Animal(
        tag_id=animal_in.tag_id.strip().upper(),
        name=animal_in.name,
        breed=animal_in.breed,
        age_months=animal_in.age_months,
        gender=animal_in.gender,
        health_status=animal_in.health_status,
        location=animal_in.location,
        notes=animal_in.notes
    )
    db.add(animal)
    db.commit()
    db.refresh(animal)
    return animal


@router.get("/{tag_or_id}", response_model=AnimalOut)
def get_animal_profile(tag_or_id: str, db: Session = Depends(get_db)):
    """Fetches single animal profile by either numeric ID or Tag ID."""
    animal = None
    if tag_or_id.isdigit():
        animal = db.query(Animal).filter(Animal.id == int(tag_or_id)).first()
    if not animal:
        animal = db.query(Animal).filter(Animal.tag_id == tag_or_id.upper()).first()

    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Animal '{tag_or_id}' not found."
        )
    return animal


@router.put("/{tag_or_id}", response_model=AnimalOut)
def update_animal_profile(tag_or_id: str, update_in: AnimalUpdate, db: Session = Depends(get_db)):
    """Updates an existing cattle profile details and health status."""
    animal = None
    if tag_or_id.isdigit():
        animal = db.query(Animal).filter(Animal.id == int(tag_or_id)).first()
    if not animal:
        animal = db.query(Animal).filter(Animal.tag_id == tag_or_id.upper()).first()

    if not animal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Animal not found.")

    update_data = update_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(animal, field, value)

    db.commit()
    db.refresh(animal)
    return animal


@router.get("/{tag_or_id}/history", response_model=List[ScreeningOut])
def get_animal_screening_history(tag_or_id: str, db: Session = Depends(get_db)):
    """Retrieves full historical screening records and veterinary reviews for a specific animal."""
    animal = None
    if tag_or_id.isdigit():
        animal = db.query(Animal).filter(Animal.id == int(tag_or_id)).first()
    if not animal:
        animal = db.query(Animal).filter(Animal.tag_id == tag_or_id.upper()).first()

    if not animal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Animal not found.")

    screenings = (
        db.query(ScreeningRecord)
        .filter(ScreeningRecord.animal_id == animal.id)
        .order_by(ScreeningRecord.created_at.desc())
        .all()
    )

    results = []
    for s in screenings:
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
                animal_tag=animal.tag_id,
                animal_name=animal.name,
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
