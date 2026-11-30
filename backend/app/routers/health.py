"""
System Health and Model Readiness Status Router.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from ..database import get_db
from ..ml.model_loader import get_model_status_info
from ..config import THRESHOLD_LSD, THRESHOLD_NORMAL, SYSTEM_DISCLAIMER
from ..schemas import HealthStatusResponse

router = APIRouter(prefix="/api", tags=["System Status"])


@router.get("/health", response_model=HealthStatusResponse)
def get_system_health(db: Session = Depends(get_db)):
    """
    Checks database connectivity and AI model readiness.
    If no trained .keras model is found, clearly reports that AI is NOT ready.
    """
    # 1. Check DB
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    # 2. Check Model Status
    model_status = get_model_status_info()

    return HealthStatusResponse(
        status="operational" if db_connected else "degraded",
        database_connected=db_connected,
        model_ready=model_status["ready"],
        model_path=model_status["model_path"],
        thresholds={
            "threshold_lsd": THRESHOLD_LSD,
            "threshold_normal": THRESHOLD_NORMAL,
            "uncertainty_band": f"({THRESHOLD_NORMAL} - {THRESHOLD_LSD})"
        },
        disclaimer=SYSTEM_DISCLAIMER
    )
