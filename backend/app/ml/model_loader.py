"""
AI Model Loader for HerdShield.
Loads genuine .keras model files.
If no trained model artifact exists, explicitly marks the model as NOT_READY
and disables real diagnosis without fabricating mock results.
"""

import os
import logging
from pathlib import Path
from typing import Optional, Tuple
from ..config import MODEL_PATH

logger = logging.getLogger("herdshield.ml.loader")

_MODEL = None
_MODEL_LOADED = False
_LOAD_ERROR: Optional[str] = None


def load_ai_model() -> Tuple[bool, Optional[str]]:
    """
    Attempts to load a trained .keras model from the configured MODEL_PATH.
    Returns: (is_ready, error_message_if_any)
    """
    global _MODEL, _MODEL_LOADED, _LOAD_ERROR

    model_file = Path(MODEL_PATH)
    if not model_file.exists() or not model_file.is_file():
        _MODEL = None
        _MODEL_LOADED = False
        _LOAD_ERROR = (
            f"No trained model artifact found at '{MODEL_PATH}'. "
            "Real AI diagnosis is currently disabled. Please train a MobileNetV2 model "
            "using the scripts in the 'training/' directory or place a valid .keras model file here."
        )
        logger.info("[ML Loader] %s", _LOAD_ERROR)
        return False, _LOAD_ERROR

    try:
        import tensorflow as tf
        logger.info("[ML Loader] Loading MobileNetV2 model from %s...", model_file)
        _MODEL = tf.keras.models.load_model(str(model_file), compile=False)
        _MODEL_LOADED = True
        _LOAD_ERROR = None
        logger.info("[ML Loader] Model successfully loaded into memory.")
        return True, None
    except Exception as e:
        _MODEL = None
        _MODEL_LOADED = False
        _LOAD_ERROR = f"Failed to load .keras model: {str(e)}"
        logger.error("[ML Loader] %s", _LOAD_ERROR)
        return False, _LOAD_ERROR


def get_model():
    """Returns the loaded Keras model instance, or None if not ready."""
    global _MODEL, _MODEL_LOADED
    if not _MODEL_LOADED:
        load_ai_model()
    return _MODEL


def is_model_ready() -> bool:
    """Checks if a genuine trained model is ready for inference."""
    global _MODEL_LOADED
    if not _MODEL_LOADED:
        ready, _ = load_ai_model()
        return ready
    return True


def get_model_status_info() -> dict:
    """Returns a structured dictionary of model readiness and configuration."""
    ready = is_model_ready()
    return {
        "ready": ready,
        "model_path": MODEL_PATH,
        "exists_on_disk": os.path.exists(MODEL_PATH),
        "error_message": _LOAD_ERROR if not ready else None,
        "architecture": "MobileNetV2 Transfer Learning (Binary Sigmoid Classification)"
    }
