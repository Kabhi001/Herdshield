# HerdShield: Smart Livestock Health Passport and Lumpy Skin Disease Screening System

![Project Type](https://img.shields.io/badge/Project-Student%20Prototype-emerald)
![AI Backbone](https://img.shields.io/badge/Model-MobileNetV2%20Transfer%20Learning-blue)
![Explainability](https://img.shields.io/badge/XAI-Grad--CAM-teal)
![Backend](https://img.shields.io/badge/Backend-FastAPI-009688)
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite%20%2B%20TailwindCSS-61dafb)
![Database](https://img.shields.io/badge/Database-MySQL%208.0-orange)

> **Important Clinical & Ethical Disclaimer:**  
> HerdShield is an AI-assisted research and preliminary triage decision-support tool designed to assist livestock caretakers, farm managers, and veterinary officers. **It does NOT claim to detect 100% of cases, nor does it replace a physical examination, laboratory PCR/ELISA confirmation, or clinical diagnosis by a licensed veterinarian.**

---

## 1. Project Overview

**HerdShield** addresses a major challenge in cattle epidemiology: the rapid identification and containment of **Lumpy Skin Disease (LSD)**, an infectious poxvirus causing significant milk yield loss and mortality across cattle and water buffalo herds.

### Key Capabilities
1. **Digital Livestock Health Passport:** Complete biometric records (Ear Tag ID, breed, age, sex, stall location, health status) with an immutable screening and veterinary audit history.
2. **MobileNetV2 Transfer Learning:** Deep learning feature extractor fine-tuned specifically for cutaneous nodular patterns.
3. **No Fabricated / Dummy Models:** If no trained model artifact exists at `models/mobilenetv2_lsd.keras`, the system explicitly reports that the AI model is `NOT_READY`, disables real diagnosis, and archives uploads as unanalyzed records without faking results.
4. **Grad-CAM Visual Explainability:** Generates gradient-weighted class activation heatmaps showing which skin regions contributed to the prediction, allowing veterinarians to verify that the network focused on genuine circumscribed nodules rather than background pasture or mud.
5. **Safety-First Tri-Tier Decision Triage:**
   - **Score ≤ 0.30 (`Normal`):** Low likelihood; standard herd monitoring.
   - **0.30 < Score < 0.70 (`Referred to Veterinarian`):** Uncertainty zone; automatically routed to the Veterinary Review Queue for manual inspection.
   - **Score ≥ 0.70 (`LSD Suspected`):** High suspicion; immediate alert for stall isolation and vector protection.
   - *Advisory:* Raw sigmoid scores are uncalibrated and are never presented as true biological probabilities.
6. **Veterinary Review Portal:** Clinical confirmation workspace where veterinarians can review referred cases, view Grad-CAM heatmaps, order quarantine isolation, prescribe treatments, and update cattle health status.

---

## 2. Project Architecture & Directory Structure

```
Herdshield/
├── database/
│   ├── schema.sql                 # MySQL schema (animals, screenings, vet_reviews)
│   ├── setup_db.py                # Database setup script (MySQL with SQLite automatic fallback)
│   ├── herdshield.db              # SQLite development database (pre-seeded with COW-101 to COW-105)
│   └── README.md                  # Database documentation
├── backend/
│   ├── app/
│   │   ├── config.py              # Thresholds, model path, database URL
│   │   ├── database.py            # SQLAlchemy engine & session factory
│   │   ├── models.py              # Relational ORM models
│   │   ├── schemas.py             # Pydantic schemas for request/response validation
│   │   ├── main.py                # FastAPI app with modern lifespan and static uploads mount
│   │   ├── ml/
│   │   │   ├── model_loader.py    # Safe .keras loader with NOT_READY state
│   │   │   ├── preprocessor.py    # Image validation (size, MIME, aspect) & MobileNetV2 normalization
│   │   │   └── gradcam.py         # Grad-CAM heatmap extraction and colormap blending
│   │   ├── routers/
│   │   │   ├── health.py          # GET /api/health
│   │   │   ├── animals.py         # GET/POST /api/animals, GET /api/animals/{tag}/history
│   │   │   ├── screening.py       # POST /api/predict, GET /api/screenings
│   │   │   └── reviews.py         # GET /api/reviews/referred, POST /api/reviews
│   │   └── utils/
│   │       └── decision.py        # Validated threshold evaluation engine
│   ├── uploads/
│   │   ├── originals/             # Stored cow lesion uploads
│   │   └── gradcam/               # Generated Grad-CAM heatmap overlays
│   ├── tests/
│   │   ├── test_decision.py       # Decision threshold unit tests (5/5 passing)
│   │   └── test_api.py            # FastAPI integration tests (7/7 passing)
│   └── requirements.txt           # Backend dependencies
├── training/
│   ├── dataset_checker.py         # Checks dataset structure, corrupt files, and class balance
│   ├── train_mobilenetv2.py       # Real MobileNetV2 transfer learning pipeline
│   ├── evaluate.py                # Confusion matrix, classification report, and triage analysis
│   ├── README.md                  # Dataset instructions and training guide
│   └── requirements.txt           # Training dependencies (TensorFlow, scikit-learn, etc.)
├── frontend/
│   ├── package.json
│   ├── vite.config.js             # Vite config with backend proxy (/api and /uploads)
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── App.jsx                # Main layout and tab router
│       ├── main.jsx
│       ├── services/api.js        # Centralized API service layer
│       ├── components/
│       │   ├── Navbar.jsx         # Navigation bar with real-time AI status pill
│       │   ├── StatusBanner.jsx   # Clinical disclaimer & model readiness banner
│       │   ├── GradCamViewer.jsx  # Side-by-side & blend slider heatmap viewer
│       │   └── AnimalPassport.jsx # Printable cattle health passport & history modal
│       └── pages/
│           ├── Dashboard.jsx      # Metrics overview, recent feed, quick triage stats
│           ├── ScreeningPage.jsx  # AI lesion screening studio & threshold gauge
│           ├── AnimalsPage.jsx    # Cattle registry & passport cards
│           └── VetReviewPage.jsx  # Clinical review & quarantine order workspace
├── models/                        # Target directory for trained mobilenetv2_lsd.keras
└── README.md                      # Master documentation
```

---

## 3. Quick Start Guide

### Step 1: Database Initialization
HerdShield natively supports **MySQL 8.0+** and includes an automatic **SQLite fallback** so you can run the application immediately even without a running MySQL service:

```bash
# From project root:
python database/setup_db.py
```
- If MySQL is running locally at `localhost:3306`, it creates `herdshield_db` and loads `database/schema.sql`.
- If MySQL is stopped or unconfigured, it initializes `database/herdshield.db` with 5 sample cattle profiles (`COW-101` to `COW-105`).

*(To configure custom MySQL credentials, set `DATABASE_URL=mysql+pymysql://user:password@localhost:3306/herdshield_db` in `backend/.env`)*

---

### Step 2: Start the Backend (FastAPI)

1. Open a terminal and navigate to the `backend/` folder:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```
2. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
3. Open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) in your browser to explore the interactive OpenAPI/Swagger documentation.

---

### Step 3: Start the Frontend (React + Vite + Tailwind CSS)

1. Open a second terminal and navigate to `frontend/`:
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

### Step 4: AI Model Training Pipeline (Optional / Production)

If you have a labeled cattle skin dataset (e.g. from Kaggle or Mendeley Data):

1. **Check Dataset Integrity:**
   ```bash
   cd training
   python dataset_checker.py --data_dir ./data
   ```
2. **Train MobileNetV2:**
   ```bash
   python train_mobilenetv2.py --data_dir ./data --epochs 25 --output_model ../models/mobilenetv2_lsd.keras
   ```
3. **Evaluate the Model:**
   ```bash
   python evaluate.py --model_path ../models/mobilenetv2_lsd.keras --data_dir ./data
   ```
4. Restart the backend or click **"Re-check Model"** in the frontend dashboard. The status banner will switch to `MobileNetV2: Active & Loaded`.

---

## 4. Running the Automated Test Suite

HerdShield includes comprehensive unit and integration tests covering the decision threshold engine, image validation, and API routing.

To run all tests:
```bash
pytest backend/tests -v -o pythonpath=backend
```

**Test Results:**
- `test_decision.py`: 5 passed (High suspicion, normal baseline, borderline vet triage routing, threshold validation).
- `test_api.py`: 7 passed (Health check, animal registration, graceful handling of unready model, image format rejection, screening history, veterinary reviews).
- Total: **12 passed**.

---

## 5. API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | System status, database connection, and AI model readiness. |
| `GET` | `/api/animals` | List cattle profiles with search and health status filter. |
| `POST` | `/api/animals` | Register a new cattle profile. |
| `GET` | `/api/animals/{tag}/history` | Retrieve full screening and veterinary review history for a cattle. |
| `POST` | `/api/predict` | Uploads lesion photo, performs MobileNetV2 inference + Grad-CAM, saves record. |
| `GET` | `/api/screenings` | List recent screening records. |
| `GET` | `/api/reviews/referred` | Get queue of cases needing veterinary clinical inspection. |
| `POST` | `/api/reviews` | Submit veterinary clinical diagnosis, treatment plan, and update animal status. |

---

## 6. Academic & Ethical Integrity

In adherence to scientific guidelines:
- **No fabricated metrics:** No benchmark numbers or evaluation metrics are invented.
- **Safety routing:** Cases in the uncertainty zone (`0.30 - 0.70`) are directed to veterinary review.
- **Explainability:** Grad-CAM visualizations provide transparency into model decisions.
- **Human in the loop:** Registered veterinarians retain final clinical authority for diagnosis and quarantine orders.

