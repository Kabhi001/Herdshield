# HerdShield AI Training Pipeline: MobileNetV2 for Lumpy Skin Disease (LSD)

This directory contains the complete, production-grade training and evaluation pipeline for fine-tuning **MobileNetV2** on cattle skin photographs to perform preliminary screening for Lumpy Skin Disease.

---

## 1. Directory Overview

| Script | Purpose |
|---|---|
| `dataset_checker.py` | Validates directory structure, image integrity, corrupt files, and class distribution between `LSD` and `Normal`. |
| `train_mobilenetv2.py` | Transfer learning pipeline using pre-trained ImageNet MobileNetV2, integrated data augmentation, `ModelCheckpoint`, `EarlyStopping`, and saving genuine `.keras` model artifacts. |
| `evaluate.py` | Calculates genuine confusion matrix, precision, recall, F1, ROC-AUC, and evaluates the safety tri-tier threshold routing. |
| `requirements.txt` | Core ML dependencies: TensorFlow, scikit-learn, matplotlib, pillow, tqdm. |

---

## 2. Dataset Preparation

HerdShield expects a labeled dataset organized into two primary classes:
- **`LSD`**: Photographs of cattle displaying nodular skin lesions, cutaneous eruptions, or scab formations characteristic of Lumpy Skin Disease virus (LSDV).
- **`Normal`**: Healthy cattle skin photographs or benign non-nodular controls.

### Recommended Open Datasets (Kaggle / Mendeley Data)
You can download publicly available open-access datasets:
1. **Kaggle: "Lumpy Skin Disease Dataset"** (e.g. by *Arun Sharma* or *M. E. Haque*).
2. **Mendeley Data: "Lumpy Skin Disease (LSD) image dataset"**.

### Supported Folder Structures

#### Option A: Explicit Train/Val/Test Splits
```
training/data/
├── train/
│   ├── LSD/
│   └── Normal/
├── val/
│   ├── LSD/
│   └── Normal/
└── test/
    ├── LSD/
    └── Normal/
```

#### Option B: Unified Class Folders (Automatic 80/20 Validation Split)
```
training/data/
├── LSD/
│   ├── cow_lsd_001.jpg
│   └── ...
└── Normal/
    ├── cow_norm_001.jpg
    └── ...
```

---

## 3. Step-by-Step Training Instructions

### Step 1: Install Training Dependencies
```bash
cd training
pip install -r requirements.txt
```

### Step 2: Run Dataset Integrity & Balance Check
Before training, verify that there are no corrupted images and inspect class distribution:
```bash
python dataset_checker.py --data_dir ./data
```
The checker will output:
- Total valid images scanned.
- Corrupted or unreadable files (if any).
- Exact counts for `LSD` and `Normal` classes.
- Class balance ratio.

### Step 3: Train the MobileNetV2 Transfer Learning Model
Run the training script:
```bash
python train_mobilenetv2.py --data_dir ./data --epochs 25 --batch_size 16 --lr 0.0001 --output_model ../models/mobilenetv2_lsd.keras
```

**Key Parameters:**
- `--epochs`: Number of passes through dataset (default: `20`). Early stopping will halt automatically if validation loss plateaus.
- `--batch_size`: Batch size (default: `16`).
- `--fine_tune`: Optional flag to unfreeze top convolutional layers for fine-tuning.
- `--output_model`: Location to save the best `.keras` model artifact. Default is `../models/mobilenetv2_lsd.keras`, which is the exact path loaded by the HerdShield backend.

### Step 4: Evaluate the Trained Model
Once training completes, evaluate performance against test/validation images:
```bash
python evaluate.py --model_path ../models/mobilenetv2_lsd.keras --data_dir ./data
```
The script will output:
- Precision, Recall, F1-Score for each class.
- Confusion Matrix.
- Tri-tier threshold breakdown: Direct Normal, Direct LSD Suspected, and Cases Referred to Veterinarians.

---

## 4. Safety & Ethical Model Integration

- **No Dummy Classifiers**: HerdShield strictly prohibits mock predictions. If no model has been trained yet at `models/mobilenetv2_lsd.keras`, the backend marks the system as `NOT_READY`, returns `screening_decision="Model Unavailable"`, and instructs the user to train a model or consult a veterinarian.
- **Uncertainty Band**: Cases with scores between `0.30` and `0.70` are automatically routed to the **Veterinary Review Queue** (`Referred to Veterinarian`) rather than forcing a binary classification.
- **Grad-CAM Explainability**: Each screening prediction on a trained model automatically computes class activation heatmaps so veterinarians can verify that the network focused on genuine cutaneous lesions rather than background pasture or tags.

