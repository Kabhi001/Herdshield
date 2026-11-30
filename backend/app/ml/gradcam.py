"""
Grad-CAM (Gradient-weighted Class Activation Mapping) for MobileNetV2.
Produces visual heatmaps highlighting skin regions influential to the model's prediction.
"""

import logging
from pathlib import Path
from typing import Optional, Tuple
from PIL import Image
import numpy as np

logger = logging.getLogger("herdshield.ml.gradcam")


def find_last_conv_layer_name(model) -> Optional[str]:
    """
    Finds the last 4D convolutional layer name in the given Keras model.
    For standard MobileNetV2, this is commonly 'Conv_1' or 'out_relu'.
    """
    for layer in reversed(model.layers):
        # Look for typical MobileNetV2 conv layer names or 4D output shapes
        if any(name in layer.name for name in ["Conv_1", "out_relu", "top_conv", "conv"]):
            return layer.name
        # Fallback check for 4D output tensor
        try:
            if len(layer.output_shape) == 4:
                return layer.name
        except Exception:
            continue
    return None


def generate_gradcam_heatmap(
    model,
    img_array: np.ndarray,
    target_layer_name: Optional[str] = None
) -> Optional[np.ndarray]:
    """
    Computes normalized Grad-CAM heatmap array [0.0 - 1.0] for the given input array.
    """
    try:
        import tensorflow as tf

        # If model is wrapped inside a Sequential or custom Functional head:
        # Check if base_model is a nested layer (e.g. model.get_layer('mobilenetv2...'))
        actual_model = model
        last_conv_name = target_layer_name

        if not last_conv_name:
            last_conv_name = find_last_conv_layer_name(actual_model)

        if not last_conv_name:
            # Check nested layers
            for sublayer in model.layers:
                if hasattr(sublayer, "layers"):
                    nested_conv = find_last_conv_layer_name(sublayer)
                    if nested_conv:
                        actual_model = sublayer
                        last_conv_name = nested_conv
                        break

        if not last_conv_name:
            logger.warning("[Grad-CAM] Could not identify convolutional layer for heatmap.")
            return None

        # Build Grad model mapping input -> (conv_layer.output, model.output)
        grad_inputs = actual_model.inputs if isinstance(actual_model.inputs, list) else [actual_model.inputs]
        grad_model = tf.keras.models.Model(
            inputs=grad_inputs,
            outputs=[actual_model.get_layer(last_conv_name).output, actual_model.output]
        )

        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_array)
            # Binary sigmoid output: single class score
            loss = predictions[0]

        grads = tape.gradient(loss, conv_outputs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_outputs = conv_outputs[0]
        heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        # Apply ReLU (keep positive activations)
        heatmap = tf.maximum(heatmap, 0.0)
        max_val = tf.math.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / max_val
        return heatmap.numpy()

    except Exception as e:
        logger.error("[Grad-CAM] Heatmap computation error: %s", e)
        return None


def apply_colormap_and_blend(
    original_pil: Image.Image,
    heatmap: np.ndarray,
    alpha: float = 0.45
) -> Image.Image:
    """
    Resizes heatmap to original image dimensions, applies a JET-style color lookup,
    and blends it onto the original cow photograph.
    """
    # Resize heatmap to original image size
    orig_w, orig_h = original_pil.size
    heatmap_pil = Image.fromarray(np.uint8(255 * heatmap)).resize(
        (orig_w, orig_h),
        resample=Image.Resampling.BILINEAR
    )
    heatmap_arr = np.array(heatmap_pil, dtype=np.float32) / 255.0

    # JET Colormap approximation:
    # 0.0 -> Blue, 0.5 -> Green/Yellow, 1.0 -> Red
    r = np.clip(1.5 - np.abs(4.0 * heatmap_arr - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * heatmap_arr - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * heatmap_arr - 1.0), 0.0, 1.0)

    color_heatmap = np.stack([r, g, b], axis=-1) * 255.0
    color_heatmap_pil = Image.fromarray(color_heatmap.astype(np.uint8))

    # Blend original and colored heatmap
    blended = Image.blend(original_pil.convert("RGB"), color_heatmap_pil, alpha=alpha)
    return blended


def generate_and_save_gradcam(
    model,
    img_array: np.ndarray,
    original_pil: Image.Image,
    output_dir: Path,
    filename_prefix: str = "gradcam"
) -> Tuple[Optional[str], Optional[Path]]:
    """
    Generates Grad-CAM overlay and saves it to output_dir.
    Returns: (relative_filename, absolute_path)
    """
    heatmap = generate_gradcam_heatmap(model, img_array)
    if heatmap is None:
        return None, None

    overlay_img = apply_colormap_and_blend(original_pil, heatmap)
    filename = f"{filename_prefix}_{np.random.randint(1000, 9999)}.jpg"
    filepath = output_dir / filename
    overlay_img.save(filepath, format="JPEG", quality=90)
    return filename, filepath
