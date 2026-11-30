"""
HerdShield FastAPI Main Application Entry Point.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import UPLOADS_DIR, SYSTEM_DISCLAIMER
from .routers import health, animals, screening, reviews
from .ml.model_loader import load_ai_model


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event handler: checks/loads genuine AI model on startup."""
    ready, err = load_ai_model()
    if not ready:
        print(f"[!] HerdShield Startup: {err}")
    else:
        print("[+] HerdShield AI Model loaded and ready.")
    yield


app = FastAPI(
    title="HerdShield API",
    description=(
        "Smart Livestock Health Passport and Lumpy Skin Disease (LSD) Screening System. "
        "Provides digital cattle health records, MobileNetV2 transfer learning inference, "
        "Grad-CAM visual explainability, and veterinary referral triage."
    ),
    version="1.0.0",
    lifespan=lifespan
)

# Configure Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Static Uploads (Original photographs and Grad-CAM overlays)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Include Modular Routers
app.include_router(health.router)
app.include_router(animals.router)
app.include_router(screening.router)
app.include_router(reviews.router)


@app.get("/")
def read_root():
    """Root info endpoint providing system overview and ethical notice."""
    return {
        "project": "HerdShield: Smart Livestock Health Passport & LSD Screening System",
        "documentation": "/docs",
        "disclaimer": SYSTEM_DISCLAIMER,
        "endpoints": {
            "health": "/api/health",
            "animals": "/api/animals",
            "predict": "/api/predict (POST)",
            "screenings": "/api/screenings",
            "referred_cases": "/api/reviews/referred"
        }
    }
