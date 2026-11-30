"""
HerdShield Model Evaluation & Metric Reporter
=============================================
Evaluates a trained MobileNetV2 .keras model on test or validation data.
Computes Confusion Matrix, Precision, Recall, F1-Score, ROC-AUC,
and evaluates performance across HerdShield's tri-tier decision thresholds.

Does NOT fabricate metrics; computes genuine mathematical results from data.
"""

import os
import sys
import argparse
from pathlib import Path
import numpy as np

IMG_SIZE = (224, 224)


def evaluate_model(args):
    model_path = Path(args.model_path).resolve()
    data_dir = Path(args.data_dir).resolve()

    print("=" * 70)
    print("HerdShield Model Evaluation & Validation")
    print("=" * 70)
    print(f"Model File:    {model_path}")
    print(f"Dataset Dir:   {data_dir}")
    print("=" * 70)

    # 1. Verify model file exists
    if not model_path.exists():
        print(f"\n[ERROR] Model file not found at: {model_path}")
        print("Please train a model first using `python train_mobilenetv2.py`")
        print("or place a trained .keras model file at the specified location.")
        sys.exit(1)

    # 2. Verify dataset exists
    if not data_dir.exists():
        print(f"\n[ERROR] Dataset directory not found at: {data_dir}")
        sys.exit(1)

    import tensorflow as tf
    from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, accuracy_score

    # 3. Load model
    print("\n[*] Loading Keras model...")
    try:
        model = tf.keras.models.load_model(str(model_path), compile=False)
        print("[+] Model loaded successfully.")
    except Exception as e:
        print(f"[ERROR] Failed to load model: {e}")
        sys.exit(1)

    # 4. Determine test split
    test_dir = data_dir / "test"
    if not test_dir.exists():
        test_dir = data_dir / "val"
    if not test_dir.exists():
        test_dir = data_dir

    print(f"[*] Loading evaluation images from: {test_dir}")
    test_ds = tf.keras.utils.image_dataset_from_directory(
        test_dir,
        image_size=IMG_SIZE,
        batch_size=args.batch_size,
        label_mode="binary",
        shuffle=False
    )

    class_names = test_ds.class_names
    print(f"[+] Classes detected: {class_names}")

    # 5. Extract true labels and compute model predictions
    y_true = []
    y_scores = []

    print("[*] Running inference on evaluation dataset...")
    for images, labels in test_ds:
        preds = model.predict(images, verbose=0)
        y_scores.extend(preds.flatten())
        y_true.extend(labels.numpy().flatten())

    y_true = np.array(y_true)
    y_scores = np.array(y_scores)

    if len(y_true) == 0:
        print("[ERROR] No samples found in evaluation dataset.")
        sys.exit(1)

    # Standard binary classification threshold at 0.5
    y_pred_binary = (y_scores >= 0.5).astype(int)

    # 6. Compute standard metrics
    acc = accuracy_score(y_true, y_pred_binary)
    auc = roc_auc_score(y_true, y_scores) if len(np.unique(y_true)) > 1 else 0.0
    cm = confusion_matrix(y_true, y_pred_binary)

    print("\n" + "=" * 70)
    print("Standard Binary Classification Performance (Threshold = 0.50)")
    print("=" * 70)
    print(f"Total Samples Evaluated: {len(y_true)}")
    print(f"Overall Accuracy:        {acc * 100:.2f}%")
    print(f"ROC-AUC Score:           {auc:.4f}")
    print("\nDetailed Classification Report:")
    print(classification_report(y_true, y_pred_binary, target_names=class_names, digits=4))

    print("Confusion Matrix:")
    print(f"                 Predicted {class_names[0]}  Predicted {class_names[1]}")
    print(f"Actual {class_names[0]}:    {cm[0][0]:<12} {cm[0][1]:<12}")
    print(f"Actual {class_names[1]}:    {cm[1][0]:<12} {cm[1][1]:<12}")

    # 7. HerdShield Tri-Tier Threshold Evaluation
    # Thresholds: <= 0.30 Normal, >= 0.70 LSD Suspected, (0.30 - 0.70) Referred
    t_norm = args.threshold_normal
    t_lsd = args.threshold_lsd

    lsd_suspected_mask = y_scores >= t_lsd
    normal_mask = y_scores <= t_norm
    referred_mask = (y_scores > t_norm) & (y_scores < t_lsd)

    total_samples = len(y_scores)
    referred_count = np.sum(referred_mask)
    referred_pct = (referred_count / total_samples) * 100

    print("\n" + "=" * 70)
    print(f"HerdShield Tri-Tier Safety Triage Analysis")
    print(f"Thresholds: Normal <= {t_norm:.2f} | Referred: ({t_norm:.2f}-{t_lsd:.2f}) | LSD Suspected >= {t_lsd:.2f}")
    print("=" * 70)
    print(f"Total Evaluated:                    {total_samples}")
    print(f"Direct Normal Screenings:          {np.sum(normal_mask)} ({np.sum(normal_mask)/total_samples*100:.1f}%)")
    print(f"Direct LSD Suspected Screenings:   {np.sum(lsd_suspected_mask)} ({np.sum(lsd_suspected_mask)/total_samples*100:.1f}%)")
    print(f"Referred to Veterinarian (Uncertain): {referred_count} ({referred_pct:.1f}%)")

    # High-confidence precision for LSD Suspected (assuming class 1 is LSD)
    if np.sum(lsd_suspected_mask) > 0:
        lsd_precision = np.mean(y_true[lsd_suspected_mask] == 1)
        print(f"Precision on High-Confidence LSD Queue: {lsd_precision*100:.2f}%")
    if np.sum(normal_mask) > 0:
        norm_precision = np.mean(y_true[normal_mask] == 0)
        print(f"Specificity on High-Confidence Normal Queue: {norm_precision*100:.2f}%")

    print("\n[NOTE] By routing uncertain cases ({referred_pct:.1f}%) to veterinarians,")
    print("the system avoids dangerous false negative predictions in ambiguous cases.")
    print("=" * 70)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate HerdShield MobileNetV2 Model")
    parser.add_argument("--model_path", type=str, default="../models/mobilenetv2_lsd.keras", help="Path to .keras model")
    parser.add_argument("--data_dir", type=str, default="./data", help="Path to dataset root folder")
    parser.add_argument("--batch_size", type=int, default=16, help="Batch size")
    parser.add_argument("--threshold_normal", type=float, default=0.30, help="Normal threshold")
    parser.add_argument("--threshold_lsd", type=float, default=0.70, help="LSD threshold")
    args = parser.parse_args()

    evaluate_model(args)

