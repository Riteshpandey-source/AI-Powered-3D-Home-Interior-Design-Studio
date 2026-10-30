import os
from pathlib import Path
from typing import Optional
import numpy as np
from PIL import Image
import cv2

try:
    import onnxruntime as ort
    HAS_ORT = True
except ImportError:
    HAS_ORT = False


class InpaintingPipeline:
    """
    High-performance, CPU-optimized Inpainting engine.
    - Tier 1: LaMa (Large Mask Inpainting) via ONNX Runtime when big-lama.onnx is downloaded.
    - Tier 2: Real-time Telea/Navier-Stokes harmonic boundary inpainting via OpenCV.
    Zero external API calls. Runs in 0.05s - 1.5s on standard CPU VPS.
    """

    def __init__(self, models_dir: Optional[Path] = None):
        self.models_dir = models_dir or (Path(__file__).resolve().parent.parent.parent / "models")
        self.lama_path = self.models_dir / "big-lama.onnx"
        self._session = None

    def _get_onnx_session(self):
        if not HAS_ORT:
            print("[Inpainting WARN] onnxruntime not installed in this Python environment.")
            return None
        if not self.lama_path.exists():
            print(f"[Inpainting WARN] big-lama.onnx not found at {self.lama_path}")
            return None
        if self._session is None:
            try:
                opts = ort.SessionOptions()
                opts.intra_op_num_threads = max(1, os.cpu_count() or 2)
                self._session = ort.InferenceSession(str(self.lama_path), opts, providers=["CPUExecutionProvider"])
            except Exception as e:
                print(f"[Inpainting ERROR] Could not initialize ONNX session: {e}")
                return None
        return self._session

    def inpaint(self, image_path: str, mask_path: str, output_path: str) -> str:
        """
        Execute inpainting on image with mask.
        image_path: Path to RGB base image
        mask_path: Path to mask image (white pixels indicate object to remove)
        output_path: Path to save the reconstructed output
        """
        # Load base image in RGB
        img_bgr = cv2.imread(image_path)
        if img_bgr is None:
            raise ValueError(f"Could not read base image at: {image_path}")

        # Load mask in grayscale
        mask = cv2.imread(mask_path, cv2.IMREAD_GRAYSCALE)
        if mask is None:
            raise ValueError(f"Could not read mask image at: {mask_path}")

        # Resize mask if dimensions differ from image
        h, w = img_bgr.shape[:2]
        if mask.shape[:2] != (h, w):
            mask = cv2.resize(mask, (w, h), interpolation=cv2.INTER_NEAREST)

        # Threshold mask to binary (values > 127 are marked for inpainting)
        _, mask_binary = cv2.threshold(mask, 127, 255, cv2.THRESH_BINARY)

        # Dilation scaled to image resolution ensures seamless boundary edges and covers contact shadows
        max_dim = max(h, w)
        dilation_radius = max(7, int(max_dim * 0.005))
        if dilation_radius % 2 == 0:
            dilation_radius += 1
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (dilation_radius, dilation_radius))
        mask_dilated = cv2.dilate(mask_binary, kernel, iterations=1)

        session = self._get_onnx_session()
        if session is not None:
            try:
                # LaMa ONNX Neural Inpainting Pipeline (Fast Fourier Convolutions)
                img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
                
                # Model expects 512x512 inputs
                img_512 = cv2.resize(img_rgb, (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
                mask_512 = cv2.resize(mask_dilated, (512, 512), interpolation=cv2.INTER_NEAREST).astype(np.float32) / 255.0
                mask_512 = (mask_512 > 0.5).astype(np.float32)

                img_tensor = img_512.transpose(2, 0, 1)[np.newaxis, ...]
                mask_tensor = mask_512[np.newaxis, np.newaxis, ...]

                input_names = [inp.name for inp in session.get_inputs()]
                inputs = {
                    input_names[0]: img_tensor,
                    input_names[1]: mask_tensor
                }
                outputs = session.run(None, inputs)
                result_tensor = outputs[0][0].transpose(1, 2, 0)
                
                # Check output scale: some models return [0, 255], others [0, 1]
                if result_tensor.max() <= 1.0:
                    out_rgb = np.clip(result_tensor * 255.0, 0, 255).astype(np.uint8)
                else:
                    out_rgb = np.clip(result_tensor, 0, 255).astype(np.uint8)

                # Upscale neural inpainting back to original native resolution
                inpainted_bgr = cv2.cvtColor(
                    cv2.resize(out_rgb, (w, h), interpolation=cv2.INTER_CUBIC),
                    cv2.COLOR_RGB2BGR
                )

                # Seamlessly composite: pristine original pixels outside mask, neural restoration inside mask
                blur_size = max(15, int(max_dim * 0.008))
                if blur_size % 2 == 0:
                    blur_size += 1
                mask_blur = cv2.GaussianBlur(mask_dilated.astype(np.float32) / 255.0, (blur_size, blur_size), 0)
                mask_blur_3c = np.repeat(mask_blur[:, :, np.newaxis], 3, axis=2)

                result_bgr = (
                    img_bgr.astype(np.float32) * (1.0 - mask_blur_3c) +
                    inpainted_bgr.astype(np.float32) * mask_blur_3c
                ).astype(np.uint8)

                cv2.imwrite(output_path, result_bgr)
                return output_path
            except Exception as e:
                import traceback
                print(f"[Inpainting ERROR] LaMa ONNX inference failed: {e}")
                traceback.print_exc()
                raise e

        # Safety Check: if mask covers > 85% of image, inpainting is mathematically impossible
        mask_ratio = np.count_nonzero(mask_dilated) / (h * w)
        if mask_ratio > 0.85:
            raise ValueError("Mask covers over 85% of the image. Please brush only over the specific furniture to erase.")

        # Multi-scale Inpainting for High-Resolution Photography (e.g. 3000x4000)
        # Downscale to work resolution (max 1280px) for deep spatial propagation into large furniture
        max_dim = max(h, w)
        if max_dim > 1280:
            scale_ratio = 1280.0 / max_dim
            work_w = int(w * scale_ratio)
            work_h = int(h * scale_ratio)

            img_work = cv2.resize(img_bgr, (work_w, work_h), interpolation=cv2.INTER_AREA)
            mask_work = cv2.resize(mask_dilated, (work_w, work_h), interpolation=cv2.INTER_NEAREST)

            # Inpaint at work resolution with robust propagation radius
            inpainted_work = cv2.inpaint(img_work, mask_work, inpaintRadius=9, flags=cv2.INPAINT_TELEA)

            # Upscale inpainted work back to original dimensions
            inpainted_full = cv2.resize(inpainted_work, (w, h), interpolation=cv2.INTER_CUBIC)

            # Blend: Keep original sharp background where unmasked, replace masked region with inpainted texture
            mask_float = cv2.GaussianBlur(mask_dilated.astype(np.float32) / 255.0, (11, 11), 0)
            mask_float_3c = np.repeat(mask_float[:, :, np.newaxis], 3, axis=2)

            result_bgr = (img_bgr.astype(np.float32) * (1.0 - mask_float_3c) + inpainted_full.astype(np.float32) * mask_float_3c).astype(np.uint8)
        else:
            # Direct inpainting for standard resolutions
            result_bgr = cv2.inpaint(img_bgr, mask_dilated, inpaintRadius=9, flags=cv2.INPAINT_TELEA)

        cv2.imwrite(output_path, result_bgr)
        return output_path


inpaint_pipeline = InpaintingPipeline()
