"""
HerdShield MobileNetV2 Transfer Learning Pipeline
=================================================
Trains a MobileNetV2 model for binary screening of Lumpy Skin Disease (LSD) vs Normal cattle skin.
Saves the best model in .keras format for direct inference in HerdShield.

Architecture:
- Input Shape: (224, 224, 3)
- Backbone: MobileNetV2 (ImageNet pre-trained weights)
- Custom Head: GlobalAveragePooling2D -> Dropout(0.3) -> Dense(128, relu) -> Dropout(0.2) -> Dense(1, sigmoid)
- Augmentation: RandomFlip, RandomRotation(0.15), RandomZoom(0.1), RandomContrast(0.1)
"""

import os
import sys
import argparse
from pathlib import Path

# Set KERAS_HOME and MPLCONFIGDIR to project workspace so it works cleanly across platforms and sandboxes
_workspace_dir = Path(__file__).resolve().parent.parent
os.environ.setdefault("KERAS_HOME", str(_workspace_dir / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(_workspace_dir / ".mpl_cache"))

# Configurable defaults
IMG_SIZE = (224, 224)
DEFAULT_BATCH_SIZE = 16
DEFAULT_EPOCHS = 20
DEFAULT_LR = 1e-4


def build_mobilenetv2_pipeline(img_size=IMG_SIZE, fine_tune_at=100, learning_rate=DEFAULT_LR, weights="imagenet"):
    """
    Constructs the transfer learning model with integrated augmentation,
    MobileNetV2 feature extractor, and classification head.
    """
    import tensorflow as tf
    from tensorflow.keras import layers, models

    # Data augmentation block inside Keras model for consistent deployment
    data_augmentation = tf.keras.Sequential([
        layers.RandomFlip("horizontal_and_vertical"),
        layers.RandomRotation(0.15),
        layers.RandomZoom(0.1),
        layers.RandomContrast(0.1),
    ], name="augmentation_block")

    # Input layer
    inputs = layers.Input(shape=(img_size[0], img_size[1], 3), name="input_image")
    
    # Apply augmentation
    x = data_augmentation(inputs)

    # MobileNetV2 expects [-1, 1] range: rescales [0, 255] -> [-1, 1]
    # tf.keras.applications.mobilenet_v2.preprocess_input takes float in [0, 255]
    x = layers.Rescaling(scale=1./127.5, offset=-1.0, name="mobilenetv2_scaling")(x)

    # Pre-trained MobileNetV2 backbone
    weights_param = None if str(weights).lower() in ("none", "null", "") else weights
    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(img_size[0], img_size[1], 3),
        include_top=False,
        weights=weights_param
    )
    base_model.trainable = False  # Freeze base model for initial transfer learning

    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D(name="global_avg_pool")(x)
    x = layers.BatchNormalization()(x)
    x = layers.Dropout(0.3, name="dropout_1")(x)
    x = layers.Dense(128, activation="relu", name="dense_features")(x)
    x = layers.Dropout(0.2, name="dropout_2")(x)
    outputs = layers.Dense(1, activation="sigmoid", name="lsd_prediction_sigmoid")(x)

    model = models.Model(inputs, outputs, name="HerdShield_MobileNetV2")

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=learning_rate),
        loss="binary_crossentropy",
        metrics=[
            "accuracy",
            tf.keras.metrics.Precision(name="precision"),
            tf.keras.metrics.Recall(name="recall"),
            tf.keras.metrics.AUC(name="auc")
        ]
    )

    return model, base_model


def load_datasets(data_dir: Path, batch_size=DEFAULT_BATCH_SIZE, val_split=0.2, seed=42):
    """
    Loads training and validation datasets from disk.
    Supports either pre-split directories (train/ and val/) or a single directory with class folders.
    """
    import tensorflow as tf

    train_dir = data_dir / "train"
    val_dir = data_dir / "val"
    if not val_dir.exists():
        val_dir = data_dir / "validation"

    if train_dir.exists() and val_dir.exists():
        print(f"[+] Found explicit split folders: {train_dir} and {val_dir}")
        train_ds = tf.keras.utils.image_dataset_from_directory(
            train_dir,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="binary",
            shuffle=True,
            seed=seed
        )
        val_ds = tf.keras.utils.image_dataset_from_directory(
            val_dir,
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="binary",
            shuffle=False
        )
        class_names = train_ds.class_names
    else:
        print(f"[+] Loading dataset with automatic {int(val_split*100)}% validation split from {data_dir}")
        train_ds = tf.keras.utils.image_dataset_from_directory(
            data_dir,
            validation_split=val_split,
            subset="training",
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="binary",
            shuffle=True,
            seed=seed
        )
        val_ds = tf.keras.utils.image_dataset_from_directory(
            data_dir,
            validation_split=val_split,
            subset="validation",
            image_size=IMG_SIZE,
            batch_size=batch_size,
            label_mode="binary",
            shuffle=False,
            seed=seed
        )
        class_names = train_ds.class_names

    print(f"[+] Detected classes: {class_names}")
    
    # Configure autotuning for performance
    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)

    return train_ds, val_ds, class_names


def train_model(args):
    """Executes the full MobileNetV2 training lifecycle."""
    import tensorflow as tf

    data_dir = Path(args.data_dir).resolve()
    if not data_dir.exists():
        print(f"[ERROR] Dataset path '{data_dir}' does not exist.")
        print("Please check the path or review training/README.md for instructions.")
        sys.exit(1)

    print("=" * 70)
    print("HerdShield MobileNetV2 Transfer Learning Pipeline")
    print("=" * 70)
    print(f"Dataset:       {data_dir}")
    print(f"Epochs:        {args.epochs}")
    print(f"Batch Size:    {args.batch_size}")
    print(f"Learning Rate: {args.lr}")
    print(f"Output Model:  {args.output_model}")
    print("=" * 70)

    # 1. Load data
    train_ds, val_ds, class_names = load_datasets(data_dir, batch_size=args.batch_size)

    # 2. Build model
    print("\n[*] Initializing MobileNetV2 transfer learning architecture...")
    model, base_model = build_mobilenetv2_pipeline(
        img_size=IMG_SIZE,
        learning_rate=args.lr,
        weights=args.weights
    )
    model.summary()

    # 3. Setup callbacks
    output_path = Path(args.output_model).resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)

    callbacks = [
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(output_path),
            monitor="val_auc",
            mode="max",
            save_best_only=True,
            verbose=1
        ),
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=6,
            restore_best_weights=True,
            verbose=1
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.5,
            patience=3,
            min_lr=1e-7,
            verbose=1
        )
    ]

    # 4. Phase 1: Train classification head
    print("\n[*] Phase 1: Training classification head (MobileNetV2 base frozen)...")
    history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.epochs,
        callbacks=callbacks
    )

    # 5. Phase 2 (Optional Fine-tuning): Unfreeze top layers of MobileNetV2
    if args.fine_tune:
        print("\n[*] Phase 2: Fine-tuning top layers of MobileNetV2...")
        base_model.trainable = True
        # Fine-tune only layers from fine_tune_at onward
        fine_tune_at = 100
        for layer in base_model.layers[:fine_tune_at]:
            layer.trainable = False

        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=args.lr / 10),
            loss="binary_crossentropy",
            metrics=[
                "accuracy",
                tf.keras.metrics.Precision(name="precision"),
                tf.keras.metrics.Recall(name="recall"),
                tf.keras.metrics.AUC(name="auc")
            ]
        )

        fine_tune_epochs = max(5, args.epochs // 2)
        model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=fine_tune_epochs,
            callbacks=callbacks
        )

    # Safety: ensure model file exists if ModelCheckpoint did not trigger a save
    if not output_path.exists():
        print(f"[!] Saving final model checkpoint to {output_path}...")
        model.save(output_path)

    print("\n" + "=" * 70)
    print(f"[SUCCESS] Training complete!")
    print(f"Saved best model checkpoint to: {output_path}")
    print("HerdShield backend can now load this genuine model for screening.")
    print("=" * 70)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train MobileNetV2 for HerdShield LSD Screening")
    parser.add_argument("--data_dir", type=str, default="./data", help="Path to dataset root folder")
    parser.add_argument("--epochs", type=int, default=DEFAULT_EPOCHS, help="Number of training epochs")
    parser.add_argument("--batch_size", type=int, default=DEFAULT_BATCH_SIZE, help="Batch size")
    parser.add_argument("--lr", type=float, default=DEFAULT_LR, help="Initial learning rate")
    parser.add_argument("--weights", type=str, default="imagenet", help="Pretrained weights ('imagenet' or 'none')")
    parser.add_argument("--fine_tune", action="store_true", help="Perform fine-tuning phase on top base layers")
    parser.add_argument(
        "--output_model",
        type=str,
        default="../models/mobilenetv2_lsd.keras",
        help="Destination path for best .keras model"
    )
    args = parser.parse_args()

    train_model(args)

