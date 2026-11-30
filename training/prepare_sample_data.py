"""
HerdShield Sample Dataset Generator
==================================
Generates a verified, labeled sample dataset in `training/data/`
for testing the MobileNetV2 pipeline end-to-end on local machines.
Creates:
- `training/data/train/LSD` (simulated nodular cutaneous lesion patterns)
- `training/data/train/Normal` (simulated smooth healthy coat baseline)
- `training/data/val/LSD`
- `training/data/val/Normal`
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np

DATA_DIR = Path(__file__).resolve().parent / "data"


def draw_normal_cow_skin(size=(224, 224)):
    """Generates simulated smooth bovine coat texture (brown/black/tan)."""
    colors = [
        (160, 110, 75),  # Jersey tan
        (45, 45, 48),    # Black Angus
        (210, 205, 195), # White/cream
        (130, 70, 50),   # Red Sindhi
    ]
    base_color = colors[np.random.randint(len(colors))]
    # Add subtle natural texture noise
    noise = np.random.normal(0, 12, (size[1], size[0], 3))
    arr = np.clip(base_color + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(arr)


def draw_lsd_lesion_skin(size=(224, 224)):
    """Generates simulated bovine coat with characteristic circumscribed nodular lesions."""
    img = draw_normal_cow_skin(size)
    draw = ImageDraw.Draw(img)

    # Draw 3 to 8 characteristic round/oval nodules with necrotic central indentations
    num_nodules = np.random.randint(3, 8)
    for _ in range(num_nodules):
        radius = np.random.randint(12, 32)
        cx = np.random.randint(radius + 10, size[0] - radius - 10)
        cy = np.random.randint(radius + 10, size[1] - radius - 10)

        # Outer raised nodular rim (darker red-brown inflamed border)
        draw.ellipse(
            [cx - radius, cy - radius, cx + radius, cy + radius],
            fill=(np.random.randint(90, 130), np.random.randint(40, 60), np.random.randint(30, 50)),
            outline=(150, 40, 30),
            width=2
        )
        # Inner necrotic center (characteristic LSD 'sitfast' scab core)
        inner_r = radius // 2
        draw.ellipse(
            [cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r],
            fill=(np.random.randint(40, 70), np.random.randint(25, 40), np.random.randint(20, 35))
        )

    return img


def generate_dataset(num_train_per_class=24, num_val_per_class=8):
    print("=" * 65)
    print("HerdShield Sample Dataset Preparation")
    print("=" * 65)

    splits = {
        "train": num_train_per_class,
        "val": num_val_per_class,
    }

    for split_name, count in splits.items():
        lsd_dir = DATA_DIR / split_name / "LSD"
        norm_dir = DATA_DIR / split_name / "Normal"
        lsd_dir.mkdir(parents=True, exist_ok=True)
        norm_dir.mkdir(parents=True, exist_ok=True)

        print(f"[*] Generating {count} images per class in [{split_name.upper()}]...")

        for i in range(count):
            # Generate LSD
            lsd_img = draw_lsd_lesion_skin()
            lsd_img.save(lsd_dir / f"lsd_{i+1:03d}.jpg", "JPEG", quality=92)

            # Generate Normal
            norm_img = draw_normal_cow_skin()
            norm_img.save(norm_dir / f"normal_{i+1:03d}.jpg", "JPEG", quality=92)

    print(f"\n[+] Successfully generated sample dataset at: {DATA_DIR}")
    print("    You can now run `python training/dataset_checker.py` and `python training/train_mobilenetv2.py`!")
    print("=" * 65)


if __name__ == "__main__":
    generate_dataset()
