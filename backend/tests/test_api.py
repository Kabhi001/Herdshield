"""
Integration Tests for HerdShield FastAPI Endpoints.
"""

import io
from PIL import Image
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.config import SYSTEM_DISCLAIMER

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "HerdShield" in data["project"]
    assert data["disclaimer"] == SYSTEM_DISCLAIMER


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "model_ready" in data
    assert "thresholds" in data
    assert data["thresholds"]["threshold_lsd"] == 0.70
    assert data["thresholds"]["threshold_normal"] == 0.30


def test_list_animals():
    response = client.get("/api/animals")
    assert response.status_code == 200
    animals = response.json()
    assert isinstance(animals, list)
    assert len(animals) >= 1
    # Check seeded cow
    assert any(a["tag_id"] == "COW-101" for a in animals)


def test_create_and_get_animal():
    new_tag = "COW-TEST-99"
    payload = {
        "tag_id": new_tag,
        "name": "Nandi",
        "breed": "Kankrej",
        "age_months": 28,
        "gender": "Male",
        "health_status": "Healthy",
        "location": "Paddock 4",
        "notes": "Test integration record"
    }
    # Create
    create_resp = client.post("/api/animals", json=payload)
    assert create_resp.status_code in [201, 400]  # 400 if already created in earlier test run

    # Fetch
    get_resp = client.get(f"/api/animals/{new_tag}")
    assert get_resp.status_code == 200
    fetched = get_resp.json()
    assert fetched["tag_id"] == new_tag
    assert fetched["breed"] == "Kankrej"


def test_predict_with_unready_model_handles_gracefully():
    """
    Requirement 4 & 5: When no trained .keras model exists,
    system must NOT fabricate dummy results, but clearly report
    that the AI model is not ready.
    """
    # Create small valid test image in memory
    img = Image.new("RGB", (100, 100), color=(180, 120, 90))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    buf.seek(0)

    files = {"file": ("test_cow.jpg", buf, "image/jpeg")}
    data = {"tag_id": "COW-101"}

    response = client.post("/api/predict", files=files, data=data)
    assert response.status_code == 200
    body = response.json()

    assert body["animal_tag"] == "COW-101"
    # If no trained .keras is placed yet, model_ready must be False and diagnosis disabled
    if not body["model_ready"]:
        assert body["raw_score"] is None
        assert body["screening_decision"] == "Model Unavailable"
        assert "NOT READY" in body["decision_reasoning"]
    else:
        # If a model was loaded, verify genuine outputs
        assert isinstance(body["raw_score"], float)
        assert body["screening_decision"] in ["Normal", "LSD Suspected", "Referred to Veterinarian"]


def test_predict_rejects_invalid_file_type():
    fake_txt = io.BytesIO(b"Hello world, not an image")
    files = {"file": ("document.txt", fake_txt, "text/plain")}
    data = {"tag_id": "COW-101"}

    response = client.post("/api/predict", files=files, data=data)
    assert response.status_code == 400
    assert "Unsupported" in response.json()["detail"]


def test_screenings_and_review_workflow():
    # 1. Fetch screenings
    s_resp = client.get("/api/screenings")
    assert s_resp.status_code == 200
    screenings = s_resp.json()
    assert isinstance(screenings, list)

    if len(screenings) > 0:
        target_screening_id = screenings[0]["id"]

        # 2. Submit a veterinary review
        rev_payload = {
            "screening_id": target_screening_id,
            "veterinarian_name": "Dr. Kavita Verma, BVSc",
            "license_number": "VET-MH-8842",
            "clinical_decision": "Confirmed Normal",
            "treatment_plan": "Routine mineral supplements",
            "isolation_recommended": False,
            "review_notes": "Skin condition is superficial dermatitis, not LSD."
        }
        rev_resp = client.post("/api/reviews", json=rev_payload)
        assert rev_resp.status_code == 201
        rev_data = rev_resp.json()
        assert rev_data["veterinarian_name"] == "Dr. Kavita Verma, BVSc"
        assert rev_data["clinical_decision"] == "Confirmed Normal"

    # 3. Check referred cases endpoint
    ref_resp = client.get("/api/reviews/referred")
    assert ref_resp.status_code == 200
    assert isinstance(ref_resp.json(), list)
