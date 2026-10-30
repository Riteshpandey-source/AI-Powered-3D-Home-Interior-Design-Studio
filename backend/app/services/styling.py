import cv2
import numpy as np


class ArchitecturalStylingEngine:
    """
    Transforms room lighting, architectural atmosphere, and materials
    based on requested style (Scandinavian, Japandi, Industrial Loft, Luxury Modern, etc.).
    Preserves spatial geometry while altering color temperature, ambient mood, and lighting contrast.
    """

    def apply_style(self, image_path: str, output_path: str, style_name: str, strength: float = 0.75) -> str:
        img_bgr = cv2.imread(image_path)
        if img_bgr is None:
            raise ValueError(f"Could not load image at: {image_path}")

        style_lower = style_name.lower()
        hsv = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
        h, s, v = cv2.split(hsv)

        if "scandinavian" in style_lower or "nordic" in style_lower or "japandi" in style_lower:
            # Bright, airy, soft natural warmth, lower saturated neutrals
            v = np.clip(v * 1.12 + 10, 0, 255)
            s = np.clip(s * 0.85, 0, 255)
            # Warm color temperature shift (increase Red/Green slightly)
            b, g, r = cv2.split(img_bgr.astype(np.float32))
            r = np.clip(r * 1.05 + 5, 0, 255)
            b = np.clip(b * 0.95, 0, 255)
            styled = cv2.merge([b, g, r])

        elif "industrial" in style_lower or "loft" in style_lower:
            # High contrast, deep shadows, moody tungsten warmth
            v = np.clip((v - 128) * 1.15 + 128, 0, 255)
            s = np.clip(s * 0.90, 0, 255)
            b, g, r = cv2.split(img_bgr.astype(np.float32))
            r = np.clip(r * 1.08 + 8, 0, 255)
            b = np.clip(b * 0.88, 0, 255)
            styled = cv2.merge([b, g, r])

        elif "luxury" in style_lower or "modern" in style_lower:
            # Elegant contrast, rich dynamic range, crisp whites and deep blacks
            v = np.clip((v - 128) * 1.20 + 128, 0, 255)
            s = np.clip(s * 1.05, 0, 255)
            styled = img_bgr.astype(np.float32)

        elif "biophilic" in style_lower or "bohemian" in style_lower:
            # Vibrant botanical greens, sunny daylight
            b, g, r = cv2.split(img_bgr.astype(np.float32))
            g = np.clip(g * 1.10 + 6, 0, 255)
            v = np.clip(v * 1.08 + 5, 0, 255)
            styled = cv2.merge([b, g, r])

        else:
            # Default balanced modern lighting
            v = np.clip(v * 1.05 + 5, 0, 255)
            styled = img_bgr.astype(np.float32)

        # Blend styled output with original according to strength factor
        blended = cv2.addWeighted(styled, strength, img_bgr.astype(np.float32), 1.0 - strength, 0)
        result_bgr = np.clip(blended, 0, 255).astype(np.uint8)

        # Subtle bilateral smoothing to give smooth architectural paint and plaster finish
        result_bgr = cv2.bilateralFilter(result_bgr, d=5, sigmaColor=25, sigmaSpace=25)

        cv2.imwrite(output_path, result_bgr)
        return output_path


styling_engine = ArchitecturalStylingEngine()
