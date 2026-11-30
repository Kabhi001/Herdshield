"""
Image Validation and Preprocessing for MobileNetV2.
"""

import io
import uuid
from pathlib import Path
from typing import Tuple
from PIL import Image
import numpy as np

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
TARGET_IMAGE_SIZE = (224, 224)


def validate_image_upload(file_bytes: bytes, filename: str, content_type: str) -> Tuple[bool, str, Image.Image | None]:
    """
    Validates uploaded file size, extension, MIME type, and Pillow decoding integrity.
    Returns: (is_valid, error_message, PIL_Image_or_None)
    """
    # 1. Size Check
    if len(file_bytes) == 0:
        return False, "Uploaded image is empty.", None
    if len(file_bytes) > MAX_FILE_SIZE_BYTES:
        return False, f"File exceeds maximum allowed size of {MAX_FILE_SIZE_BYTES // (1024*1024)}MB.", None

    # 2. Extension Check
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        return False, f"Unsupported file extension '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}", None

    # 3. Content-Type Check
    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        return False, f"Unsupported content-type '{content_type}'. Allowed: {', '.join(ALLOWED_MIME_TYPES)}", None

    # 4. Pillow Decoding & Dimension Check
    try:
        img = Image.open(io.BytesIO(file_bytes))
        img.verify()  # Verifies file integrity
        # Re-open after verify as verify closes the file stream
        img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    except Exception as e:
        return False, f"Corrupted or invalid image file: {str(e)}", None

    width, height = img.size
    if width < 64 or height < 64:
        return False, f"Image dimensions ({width}x{height}) are too small. Minimum resolution is 64x64.", None

    return True, "", img


def preprocess_for_mobilenetv2(pil_img: Image.Image) -> np.ndarray:
    """
    Resizes PIL image to (224, 224) and normalizes pixel values to [-1, 1],
    matching MobileNetV2 preprocessing specifications.
    Returns: batch array of shape (1, 224, 224, 3)
    """
    resized = pil_img.resize(TARGET_IMAGE_SIZE, Image.Resampling.BILINEAR)
    img_array = np.array(resized, dtype=np.float32)
    # MobileNetV2 normalizes [0, 255] -> [-1, 1]
    img_array = (img_array / 127.5) - 1.0
    return np.expand_dims(img_array, axis=0)


def save_image_to_disk(pil_img: Image.Image, output_dir: Path, prefix: str = "cow") -> Tuple[str, Path]:
    """
    Saves PIL Image to the specified directory with a unique filename.
    Returns: (relative_filename, absolute_path)
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{prefix}_{uuid.uuid4().hex[:10]}.jpg"
    filepath = output_dir / filename
    pil_img.save(filepath, format="JPEG", quality=90)
    return filename, filepath
