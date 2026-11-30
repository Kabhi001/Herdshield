"""
Configurable Decision & Threshold Routing Engine.

Ensures safety-first triage:
- High suspicion -> 'LSD Suspected'
- Clear negative -> 'Normal'
- Equivocal / borderline -> 'Referred to Veterinarian'

Explicitly avoids treating raw model outputs as calibrated clinical probabilities.
"""

from typing import Tuple
from ..config import THRESHOLD_LSD, THRESHOLD_NORMAL


def validate_thresholds(threshold_normal: float, threshold_lsd: float) -> bool:
    """Validates that configured thresholds form a sensible partition."""
    return 0.0 < threshold_normal < threshold_lsd < 1.0


def evaluate_screening_score(
    score: float,
    threshold_normal: float = THRESHOLD_NORMAL,
    threshold_lsd: float = THRESHOLD_LSD
) -> Tuple[str, str, str, str]:
    """
    Evaluates a raw model output score into a 3-tier clinical triage category.

    Args:
        score: Raw float output from MobileNetV2 (0.0 to 1.0)
        threshold_normal: Upper bound for normal categorization (default 0.30)
        threshold_lsd: Lower bound for high suspicion categorization (default 0.70)

    Returns:
        (decision, confidence_category, reasoning, recommendation)
    """
    if score is None or not (0.0 <= score <= 1.0):
        return (
            "Model Unavailable",
            "N/A",
            "Invalid or missing numerical model score.",
            "Schedule manual clinical examination."
        )

    if not validate_thresholds(threshold_normal, threshold_lsd):
        # Fallback to safe defaults if misconfigured
        threshold_normal, threshold_lsd = 0.30, 0.70

    if score >= threshold_lsd:
        category = "High" if score >= 0.85 else "Moderate"
        decision = "LSD Suspected"
        reasoning = (
            f"Model output score ({score:.3f}) exceeds the high-suspicion threshold (>{threshold_lsd:.2f}). "
            "Visual features show nodular patterns consistent with Lumpy Skin Disease lesions."
        )
        recommendation = (
            "High priority: Isolate the animal in a dedicated vector-controlled stall. "
            "Notify the attending veterinarian for physical confirmation and potential PCR/biopsy sampling."
        )

    elif score <= threshold_normal:
        category = "High" if score <= 0.15 else "Moderate"
        decision = "Normal"
        reasoning = (
            f"Model output score ({score:.3f}) is within the normal baseline (≤{threshold_normal:.2f}). "
            "No prominent characteristic nodular lesions detected in the analyzed skin region."
        )
        recommendation = (
            "Continue standard herd management and daily observations. "
            "Re-screen immediately if fever, decreased milk yield, or skin changes develop."
        )

    else:
        # Equivocal uncertainty band
        category = "Uncertain"
        decision = "Referred to Veterinarian"
        reasoning = (
            f"Model output score ({score:.3f}) falls within the uncertain/borderline band "
            f"({threshold_normal:.2f} - {threshold_lsd:.2f}). Automated classification cannot "
            "confidently distinguish between benign dermatological variations and early-stage lesions."
        )
        recommendation = (
            "Automatic referral to Veterinary Review Queue. Case requires clinical inspection "
            "by a veterinarian to rule out pseudo-lumpy skin disease, insect bites, or dermatophilosis."
        )

    return decision, category, reasoning, recommendation
