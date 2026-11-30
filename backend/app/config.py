"""
HerdShield Backend Configuration
Handles database connections, threshold settings, and model path configurations.
"""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

# Database configuration
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = os.getenv("MYSQL_PORT", "3306")
MYSQL_DB = os.getenv("MYSQL_DB", "herdshield_db")

DEFAULT_MYSQL_URL = f"mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}"
DEFAULT_SQLITE_URL = f"sqlite:///{PROJECT_ROOT}/database/herdshield.db"

# Allows direct override via environment variable
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_MYSQL_URL)

# AI Model Configuration
# Expected location of trained MobileNetV2 model
MODEL_PATH = os.getenv("MODEL_PATH", str(PROJECT_ROOT / "models" / "mobilenetv2_lsd.keras"))

# Decision Threshold Configuration
# Scores >= THRESHOLD_LSD -> 'LSD Suspected'
# Scores <= THRESHOLD_NORMAL -> 'Normal'
# Scores between THRESHOLD_NORMAL and THRESHOLD_LSD -> 'Referred to Veterinarian' (Uncertainty zone)
THRESHOLD_LSD = float(os.getenv("THRESHOLD_LSD", "0.70"))
THRESHOLD_NORMAL = float(os.getenv("THRESHOLD_NORMAL", "0.30"))

# Static Upload Directory
UPLOADS_DIR = BASE_DIR / "uploads"
ORIGINALS_DIR = UPLOADS_DIR / "originals"
GRADCAM_DIR = UPLOADS_DIR / "gradcam"

# Ensure directories exist
ORIGINALS_DIR.mkdir(parents=True, exist_ok=True)
GRADCAM_DIR.mkdir(parents=True, exist_ok=True)

# Ethical & Clinical Non-replacement Disclaimer
SYSTEM_DISCLAIMER = (
    "DISCLAIMER: HerdShield is an AI-assisted research and preliminary triage tool designed to "
    "assist livestock caretakers and veterinary teams. It does NOT claim to detect 100% of cases, "
    "nor does it replace a comprehensive physical examination, laboratory PCR/ELISA confirmation, "
    "or clinical diagnosis by a licensed veterinarian."
)
