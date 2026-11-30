"""
HerdShield Dataset Checker & Validator
======================================
Validates dataset directory structure, checks class distribution between LSD and Normal classes,
identifies corrupted or unreadable images, and reports dataset balance.
"""

import os
import sys
import argparse
from pathlib import Path
from PIL import Image

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
EXPECTED_CLASSES = ["LSD", "Normal"]


def normalize_class_name(name: str) -> str:
    """Normalizes variations in folder names to 'LSD' or 'Normal'."""
    lower = name.lower().replace("_", " ").replace("-", " ").strip()
    if any(k in lower for k in ["lsd", "lumpy", "lumpy skin"]):
        return "LSD"
    if any(k in lower for k in ["normal", "healthy", "non lsd", "control"]):
        return "Normal"
    return name


def scan_class_directory(dir_path: Path):
    """Scans a single directory for valid and corrupt image files."""
    valid_files = []
    corrupt_files = []
    resolutions = []

    if not dir_path.exists() or not dir_path.is_dir():
        return valid_files, corrupt_files, resolutions

    for file_path in dir_path.iterdir():
        if not file_path.is_file():
            continue
        if file_path.suffix.lower() not in VALID_EXTENSIONS:
            continue

        try:
            with Image.open(file_path) as img:
                img.verify()
            # Reopen to get dimensions and mode
            with Image.open(file_path) as img:
                w, h = img.size
                resolutions.append((w, h))
            valid_files.append(file_path)
        except Exception as e:
            corrupt_files.append((file_path.name, str(e)))

    return valid_files, corrupt_files, resolutions


def inspect_dataset(data_dir: Path):
    """Performs deep inspection of dataset structure and distribution."""
    print("=" * 70)
    print("HerdShield Dataset Checker & Integrity Validator")
    print("=" * 70)
    print(f"Target Directory: {data_dir.resolve()}")

    if not data_dir.exists():
        print(f"\n[ERROR] Directory '{data_dir}' does not exist.")
        print("Please provide a valid path containing labeled dataset folders.")
        return False

    # Check whether directory follows split layout (train/val/test) or flat (LSD/Normal)
    subdirs = [d for d in data_dir.iterdir() if d.is_dir()]
    subdir_names = [d.name.lower() for d in subdirs]

    has_splits = any(s in subdir_names for s in ["train", "training"])
    
    splits_to_check = {}
    if has_splits:
        for split in ["train", "val", "validation", "valid", "test"]:
            match = next((d for d in subdirs if d.name.lower() == split), None)
            if match:
                splits_to_check[split] = match
    else:
        splits_to_check["all"] = data_dir

    total_valid_all = 0
    total_corrupt_all = 0
    distribution = {"LSD": 0, "Normal": 0}

    for split_name, split_path in splits_to_check.items():
        print(f"\n--- Checking Split: [{split_name.upper()}] ({split_path}) ---")
        class_folders = [d for d in split_path.iterdir() if d.is_dir()]
        
        found_classes = {}
        for cf in class_folders:
            norm_name = normalize_class_name(cf.name)
            found_classes[norm_name] = cf

        missing = [c for c in EXPECTED_CLASSES if c not in found_classes]
        if missing:
            print(f"[!] Warning: Missing class folder(s) {missing} in '{split_name}'.")

        for expected in EXPECTED_CLASSES:
            if expected in found_classes:
                folder = found_classes[expected]
                valid, corrupt, res = scan_class_directory(folder)
                distribution[expected] += len(valid)
                total_valid_all += len(valid)
                total_corrupt_all += len(corrupt)

                avg_w = sum(w for w, h in res) / len(res) if res else 0
                avg_h = sum(h for w, h in res) / len(res) if res else 0

                print(f"  • Class '{expected}': {len(valid)} valid images (folder: '{folder.name}')")
                if res:
                    print(f"    Avg resolution: {int(avg_w)}x{int(avg_h)}px")
                if corrupt:
                    print(f"    [!] {len(corrupt)} corrupt file(s) found:")
                    for fname, reason in corrupt[:3]:
                        print(f"        - {fname}: {reason}")
                    if len(corrupt) > 3:
                        print(f"        ... and {len(corrupt) - 3} more.")
            else:
                print(f"  • Class '{expected}': 0 images (folder not found)")

    print("\n" + "=" * 70)
    print("Summary & Class Balance Report")
    print("=" * 70)
    print(f"Total Valid Images Scanned: {total_valid_all}")
    print(f"Total Corrupt Images:        {total_corrupt_all}")
    print(f"LSD Class Images:            {distribution['LSD']}")
    print(f"Normal Class Images:         {distribution['Normal']}")

    if total_valid_all == 0:
        print("\n[FAIL] No valid images found. Check that dataset folders contain .jpg or .png images.")
        return False

    lsd_count = distribution["LSD"]
    norm_count = distribution["Normal"]

    if lsd_count == 0 or norm_count == 0:
        print("\n[FAIL] Both 'LSD' and 'Normal' classes must contain at least 1 image to train.")
        return False

    ratio = lsd_count / norm_count if norm_count > 0 else float("inf")
    print(f"Class Ratio (LSD / Normal):  {ratio:.2f}")

    if ratio < 0.5 or ratio > 2.0:
        print("[!] Note: Dataset shows class imbalance. Data augmentation or class weights")
        print("    will be applied during training to mitigate skew.")
    else:
        print("[+] Dataset is well-balanced.")

    print("\n[PASS] Dataset structure is ready for MobileNetV2 training pipeline.")
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="HerdShield Dataset Checker")
    parser.add_argument(
        "--data_dir",
        type=str,
        default="./data",
        help="Path to dataset root folder (default: ./data)"
    )
    args = parser.parse_args()

    success = inspect_dataset(Path(args.data_dir))
    sys.exit(0 if success else 1)

