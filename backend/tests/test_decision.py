"""
Unit Tests for HerdShield Decision Threshold Engine.
"""

import pytest
from app.utils.decision import evaluate_screening_score, validate_thresholds


def test_validate_thresholds():
    assert validate_thresholds(0.30, 0.70) is True
    assert validate_thresholds(0.40, 0.60) is True
    # Inverted or out of bounds
    assert validate_thresholds(0.70, 0.30) is False
    assert validate_thresholds(-0.1, 0.70) is False
    assert validate_thresholds(0.30, 1.20) is False


def test_high_suspicion_routing():
    # Very high score >= 0.85 -> High confidence LSD Suspected
    decision, cat, reason, rec = evaluate_screening_score(0.92, 0.30, 0.70)
    assert decision == "LSD Suspected"
    assert cat == "High"
    assert "exceeds the high-suspicion threshold" in reason
    assert "Isolate the animal" in rec

    # Moderate suspicion score 0.70 <= score < 0.85
    decision, cat, reason, rec = evaluate_screening_score(0.75, 0.30, 0.70)
    assert decision == "LSD Suspected"
    assert cat == "Moderate"


def test_normal_baseline_routing():
    # Very low score <= 0.15 -> High confidence Normal
    decision, cat, reason, rec = evaluate_screening_score(0.08, 0.30, 0.70)
    assert decision == "Normal"
    assert cat == "High"
    assert "normal baseline" in reason

    # Moderate normal score 0.15 < score <= 0.30
    decision, cat, reason, rec = evaluate_screening_score(0.25, 0.30, 0.70)
    assert decision == "Normal"
    assert cat == "Moderate"


def test_uncertain_triage_routing_to_vet():
    # Equivocal uncertainty band 0.30 < score < 0.70
    decision, cat, reason, rec = evaluate_screening_score(0.52, 0.30, 0.70)
    assert decision == "Referred to Veterinarian"
    assert cat == "Uncertain"
    assert "uncertain/borderline band" in reason
    assert "Automatic referral to Veterinary Review Queue" in rec

    # Borderline boundary test
    decision, cat, _, _ = evaluate_screening_score(0.40, 0.30, 0.70)
    assert decision == "Referred to Veterinarian"
    assert cat == "Uncertain"


def test_invalid_score_handling():
    decision, cat, reason, _ = evaluate_screening_score(None)
    assert decision == "Model Unavailable"
    assert cat == "N/A"

    decision, cat, _, _ = evaluate_screening_score(1.5)
    assert decision == "Model Unavailable"
