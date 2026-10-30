import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter


class ImageEnhancerPipeline:
    """
    Image Enhancement and Super-Resolution Pipeline.
    Supports:
    - 2x and 4x high-fidelity upscaling with edge-preserving Lanczos/Bicubic resampling
    - Adaptive unsharp masking for crisp architectural lines and facade details
    - Tone equalization and noise reduction
    """

    def enhance(
        self,
        image_path: str,
        output_path: str,
        scale_factor: int = 2,
        denoise: bool = True,
        sharpen: bool = True
    ) -> str:
        img_bgr = cv2.imread(image_path)
        if img_bgr is None:
            raise ValueError(f"Could not load image at: {image_path}")

        h, w = img_bgr.shape[:2]
        target_w = w * scale_factor
        target_h = h * scale_factor

        # Denoising
        if denoise:
            # Fast bilateral filtering preserving architectural edges while smoothing texture grain
            processed = cv2.bilateralFilter(img_bgr, d=5, sigmaColor=35, sigmaSpace=35)
        else:
            processed = img_bgr

        # Super-resolution interpolation
        upscaled = cv2.resize(processed, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)

        # Architectural edge sharpening via unsharp masking
        if sharpen:
            gaussian = cv2.GaussianBlur(upscaled, (0, 0), sigmaX=1.5)
            # Add weighted difference (high-frequency components)
            upscaled = cv2.addWeighted(upscaled, 1.35, gaussian, -0.35, 0)

        # Local contrast enhancement (CLAHE on L-channel in LAB space)
        lab = cv2.cvtColor(upscaled, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        clahe = cv2.createCLAHE(clipLimit=1.8, tileGridSize=(8, 8))
        cl = clahe.apply(l)
        limg = cv2.merge((cl, a, b))
        enhanced_bgr = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)

        cv2.imwrite(output_path, enhanced_bgr)
        return output_path


enhancer_pipeline = ImageEnhancerPipeline()
