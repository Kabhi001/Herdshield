"""
Screening & AI Prediction Router.
Handles image uploads, preprocessing, MobileNetV2 inference, Grad-CAM generation,
and safe clinical triage decision routing.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from ..database import get_db
from ..models import Animal, ScreeningRecord
from ..schemas import PredictResponse, ScreeningOut, VetReviewOut
from ..config import ORIGINALS_DIR, GRADCAM_DIR, SYSTEM_DISCLAIMER
from ..ml.preprocessor import validate_image_upload, preprocess_for_mobilenetv2, save_image_to_disk
from ..ml.model_loader import is_model_ready, get_model, get_model_status_info
from ..ml.gradcam import generate_and_save_gradcam
from ..utils.decision import evaluate_screening_score

router = APIRouter(prefix="/api", tags=["LSD Screening & AI Inference"])


@router.post("/predict", response_model=PredictResponse)
async def screen_skin_image(
    file: UploadFile = File(..., description="Photograph of cattle skin lesion"),
    tag_id: Optional[str] = Form(None, description="Animal Tag ID (e.g. COW-101)"),
    animal_id: Optional[int] = Form(None, description="Numeric Animal Database ID"),
    db: Session = Depends(get_db)
):
    """
    Core AI Screening Endpoint:
    1. Validates uploaded cow skin photo (MIME, dimensions, integrity).
    2. Identifies or verifies the cattle profile.
    3. Checks whether a genuine trained .keras model is available.
       - If NOT ready: disables diagnosis, saves image as unanalyzed, and returns status.
       - If ready: performs real MobileNetV2 inference + Grad-CAM heatmap visualization.
    4. Routes score through safety-validated decision thresholds.
    5. Saves screening record in the database.
    """
    # 1. Resolve Animal Profile
    animal = None
    if animal_id:
        animal = db.query(Animal).filter(Animal.id == animal_id).first()
    elif tag_id:
        animal = db.query(Animal).filter(Animal.tag_id == tag_id.strip().upper()).first()

    if not animal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Cattle profile not found. Please provide a valid Tag ID or numeric Animal ID."
        )

    # 2. Read and Validate Uploaded Image
    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Failed to read file: {e}")

    is_valid, err_msg, pil_img = validate_image_upload(
        contents,
        filename=file.filename or "upload.jpg",
        content_type=file.content_type or ""
    )
    if not is_valid or pil_img is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=err_msg)

    # 3. Save Original Photograph
    orig_filename, orig_path = save_image_to_disk(
        pil_img,
        output_dir=ORIGINALS_DIR,
        prefix=f"cow_{animal.tag_id}"
    )

    # 4. Check Genuine AI Model Readiness
    if not is_model_ready():
        # Requirement 4 & 5: Do NOT fabricate results or use dummy random classifiers!
        status_info = get_model_status_info()
        decision = "Model Unavailable"
        confidence_category = "N/A"
        reasoning = (
            "The AI Screening Model is currently NOT READY. "
            f"{status_info['error_message']} "
            "To safeguard animal welfare, automated diagnosis is disabled until a genuine model is trained."
        )
        recommendation = (
            "Real diagnosis cannot be performed automatically. "
            "Please consult an on-duty veterinarian for an immediate clinical checkup."
        )

        record = ScreeningRecord(
            animal_id=animal.id,
            image_path=orig_filename,
            gradcam_path=None,
            raw_score=None,
            screening_decision=decision,
            confidence_category=confidence_category,
            decision_reasoning=reasoning
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        return PredictResponse(
            model_ready=False,
            raw_score=None,
            screening_decision=decision,
            confidence_category=confidence_category,
            decision_reasoning=reasoning,
            recommendation=recommendation,
            original_image_url=f"/uploads/originals/{orig_filename}",
            gradcam_image_url=None,
            screening_id=record.id,
            animal_id=animal.id,
            animal_tag=animal.tag_id,
            disclaimer=SYSTEM_DISCLAIMER
        )

    # 5. Model IS Ready: Real MobileNetV2 Inference
    model = get_model()
    img_array = preprocess_for_mobilenetv2(pil_img)

    try:
        raw_pred = model.predict(img_array)
        # MobileNetV2 binary classification output is sigmoid in [0.0, 1.0]
        raw_score = float(raw_pred[0][0])
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Inference execution failed: {str(e)}"
        )

    # 6. Apply Validated Decision Thresholds
    decision, confidence_category, reasoning, recommendation = evaluate_screening_score(raw_score)

    # 7. Generate Explainability: Real Grad-CAM Heatmap Overlay
    gradcam_filename, _ = generate_and_save_gradcam(
        model=model,
        img_array=img_array,
        original_pil=pil_img,
        output_dir=GRADCAM_DIR,
        filename_prefix=f"cam_{animal.tag_id}"
    )

    # 8. Save Record in Database
    record = ScreeningRecord(
        animal_id=animal.id,
        image_path=orig_filename,
        gradcam_path=gradcam_filename,
        raw_score=round(raw_score, 4),
        screening_decision=decision,
        confidence_category=confidence_category,
        decision_reasoning=reasoning
    )
    db.add(record)

    # If high suspicion, update animal status to 'Under Observation' if previously Healthy
    if decision == "LSD Suspected" and animal.health_status == "Healthy":
        animal.health_status = "Under Observation"

    db.commit()
    db.refresh(record)

    return PredictResponse(
        model_ready=True,
        raw_score=round(raw_score, 4),
        screening_decision=decision,
        confidence_category=confidence_category,
        decision_reasoning=reasoning,
        recommendation=recommendation,
        original_image_url=f"/uploads/originals/{orig_filename}",
        gradcam_image_url=f"/uploads/gradcam/{gradcam_filename}" if gradcam_filename else None,
        screening_id=record.id,
        animal_id=animal.id,
        animal_tag=animal.tag_id,
        disclaimer=SYSTEM_DISCLAIMER
    )


@router.get("/screenings", response_model=List[ScreeningOut])
def list_screenings(
    decision: Optional[str] = Query(None, description="Filter by decision"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    """Lists recent screening records with animal metadata and review logs."""
    query = db.query(ScreeningRecord).order_by(desc(ScreeningRecord.created_at))
    if decision:
        query = query.filter(ScreeningRecord.screening_decision == decision)

    screenings = query.limit(limit).all()
    results = []
    for s in screenings:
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
