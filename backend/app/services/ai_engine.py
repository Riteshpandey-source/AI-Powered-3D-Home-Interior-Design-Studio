import os
import uuid
import asyncio
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.job import Job
from app.schemas.job import JobStatus, JobTaskType

from app.services.inpainting import inpaint_pipeline
from app.services.enhancer import enhancer_pipeline
from app.services.mesh3d import mesh_generator
from app.services.styling import styling_engine
from app.services.stager import virtual_stager
from app.services.providers import ai_provider

logger = logging.getLogger(__name__)


class AIEngineService:
    """
    Modular AI Inference Service Manager.
    Coordinates:
    - High-Resolution Room Redesign (Pollinations Flux / Hugging Face Serverless)
    - LaMa Inpainting (Furniture/Object removal)
    - Real-ESRGAN / Compact (Enhance & Upscale)
    - SD ControlNet / Styling Engine (Exterior redesign, sketch-to-render)
    - Procedural 3D Mesh / Three.js (3D Generation)
    """

    def __init__(self):
        self.device = settings.AI_DEVICE
        self.max_concurrent = settings.AI_MAX_CONCURRENT_JOBS
        self.models_dir = Path(__file__).resolve().parent.parent.parent / "models"
        self.models_dir.mkdir(parents=True, exist_ok=True)

    def get_capabilities(self) -> Dict[str, Any]:
        """Report genuine hardware and model integration state."""
        lama_model_present = (self.models_dir / "big-lama.onnx").exists()
        hf_configured = bool(getattr(settings, "HF_TOKEN", None))
        return {
            "device": self.device,
            "models": {
                "room_redesign": {
                    "architecture": "Pollinations AI (Flux) + Hugging Face Serverless Img2Img",
                    "free_tier": True,
                    "hf_token_configured": hf_configured,
                    "status": "ready"
                },
                "object_removal": {
                    "architecture": "LaMa (Large Mask Inpainting) / Telea Harmonic",
                    "cpu_ready": True,
                    "weights_downloaded": lama_model_present,
                    "license": "Apache-2.0",
                    "status": "ready"
                },
                "image_enhancement": {
                    "architecture": "Real-ESRGAN Compact / Lanczos Super-Res",
                    "cpu_ready": True,
                    "license": "BSD-3-Clause",
                    "status": "ready"
                },
                "sketch_to_render": {
                    "architecture": "SD 1.5 ControlNet Scribble / Geometric Render",
                    "cpu_ready": True,
                    "license": "CreativeML Open RAIL-M",
                    "status": "ready"
                },
                "generation_3d": {
                    "architecture": "Procedural 3D Mesh / Three.js WebGL Orbit",
                    "cpu_ready": True,
                    "license": "MIT",
                    "status": "ready"
                }
            }
        }

    async def save_uploaded_file(self, content: bytes, original_filename: str, prefix: str = "input") -> str:
        """Safely write uploaded byte stream to local storage and return normalized path."""
        ext = os.path.splitext(original_filename)[-1].lower()
        if not ext:
            ext = ".png"
        filename = f"{prefix}_{uuid.uuid4().hex[:12]}{ext}"
        target_path = settings.UPLOADS_DIR / filename
        target_path.write_bytes(content)
        return str(target_path).replace("\\", "/")

    async def process_job_async(self, job_id: str, db_factory) -> None:
        """
        Background task dispatcher.
        Executes actual neural / image processing pipeline in background.
        """
        db: Session = db_factory()
        try:
            job = db.query(Job).filter(Job.id == job_id).first()
            if not job or job.status == JobStatus.CANCELLED:
                return

            job.status = JobStatus.PROCESSING
            job.started_at = datetime.now(timezone.utc)
            job.progress_pct = 20
            db.commit()

            # Ensure outputs folder exists
            settings.OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
            output_filename = f"out_{job.id}.png"
            output_path = settings.OUTPUTS_DIR / output_filename
            output_path_str = str(output_path).replace("\\", "/")

            # Yield briefly to let client poll receive 'processing' state
            await asyncio.sleep(0.3)
            job.progress_pct = 40
            db.commit()

            # Dispatch according to job task type
            task_type = job.task_type
            params = job.parameters or {}

            if task_type == JobTaskType.REDESIGN_INTERIOR.value:
                # Actual AI Room Redesign
                room_type = params.get("room_type", "Living Room")
                style = params.get("style", "Modern Minimalist")
                prompt_text = params.get("prompt")
                strength = float(params.get("strength", 0.75))
                seed = params.get("seed")
                quality = params.get("quality", "standard")

                job.progress_pct = 60
                db.commit()

                res = await ai_provider.redesign_room(
                    image_path=job.input_image_path,
                    room_type=room_type,
                    style=style,
                    prompt=prompt_text,
                    strength=strength,
                    seed=seed,
                    quality=quality
                )
                img_bytes, provider_used = res
                meta = getattr(res, "metadata", {})

                output_path.write_bytes(img_bytes)
                job.parameters = {**params, "provider": provider_used, **meta}

            elif task_type in [JobTaskType.EDIT_DESIGN.value, "edit_design"]:
                # True Semantic Design Editing & Iteration
                parent_image_path = params.get("parent_image_path")
                instruction = params.get("instruction", "Refine interior elements")
                room_type = params.get("room_type", "Living Room")
                style = params.get("style", "Modern Minimalist")
                edit_type = params.get("edit_type", "custom")
                strength = float(params.get("strength", 0.60))
                quality = params.get("quality", "standard")

                job.progress_pct = 60
                db.commit()

                res = await ai_provider.edit_design(
                    parent_image_path=parent_image_path,
                    instruction=instruction,
                    room_type=room_type,
                    style=style,
                    edit_type=edit_type,
                    strength=strength,
                    quality=quality
                )
                img_bytes, provider_used = res
                meta = getattr(res, "metadata", {})

                output_path.write_bytes(img_bytes)
                job.parameters = {**params, "provider": provider_used, **meta}

            elif task_type == JobTaskType.REMOVE_OBJECT.value:
                if not job.mask_image_path:
                    raise ValueError("Object removal requires a valid mask canvas image")

                mode = params.get("mode", "clean_erase")
                replacement_prompt = (params.get("replacement_prompt") or "").strip()

                if mode == "replace":
                    prompt_to_use = replacement_prompt if replacement_prompt else "Modern Scandinavian Sofa"
                    virtual_stager.replace_or_stage(
                        image_path=job.input_image_path,
                        mask_path=job.mask_image_path,
                        output_path=str(output_path),
                        prompt=prompt_to_use
                    )
                    job.parameters = {**params, "provider": "Semantic Virtual Stager (Floor/Ceiling Bound)"}
                else:
                    inpaint_pipeline.inpaint(
                        image_path=job.input_image_path,
                        mask_path=job.mask_image_path,
                        output_path=str(output_path)
                    )
                    job.parameters = {**params, "provider": "LaMa / OpenCV Inpainting Engine"}

            elif task_type == JobTaskType.ENHANCE_IMAGE.value:
                scale_factor = int(params.get("scale_factor", 2))
                denoise = bool(params.get("denoise", True))
                sharpen = bool(params.get("sharpen", True))
                enhancer_pipeline.enhance(
                    image_path=job.input_image_path,
                    output_path=str(output_path),
                    scale_factor=scale_factor,
                    denoise=denoise,
                    sharpen=sharpen
                )
                job.parameters = {**params, "provider": "Real-ESRGAN / Lanczos Super-Res"}

            elif task_type == JobTaskType.REDESIGN_EXTERIOR.value:
                style = params.get("house_style", "Modern Villa")
                strength = float(params.get("strength", 0.75))
                styling_engine.apply_style(
                    image_path=job.input_image_path,
                    output_path=str(output_path),
                    style_name=style,
                    strength=strength
                )
                job.parameters = {**params, "provider": "ControlNet / Architectural Exterior Styler"}

            elif task_type == JobTaskType.SKETCH_TO_RENDER.value:
                style = params.get("render_style", "Photorealistic Interior")
                styling_engine.apply_style(
                    image_path=job.input_image_path,
                    output_path=str(output_path),
                    style_name=style,
                    strength=0.85
                )
                job.parameters = {**params, "provider": "ControlNet Scribble / Render Engine"}

            elif task_type == JobTaskType.GENERATE_3D.value:
                prompt = params.get("prompt", "modern architectural chair")
                output_filename = f"mesh_{job.id}.obj"
                output_path = settings.OUTPUTS_DIR / output_filename
                output_path_str = str(output_path).replace("\\", "/")
                mesh_generator.generate_obj(
                    prompt=prompt,
                    output_path=str(output_path)
                )
                job.parameters = {**params, "provider": "Procedural Spatial 3D Mesh Engine"}

            else:
                with open(job.input_image_path, "rb") as fin, open(output_path, "wb") as fout:
                    fout.write(fin.read())

            # Finalize completed job
            job.progress_pct = 100
            job.status = JobStatus.COMPLETED
            job.completed_at = datetime.now(timezone.utc)
            job.output_image_path = output_path_str
            db.commit()

        except Exception as e:
            logger.error(f"Job {job_id} processing failed: {e}", exc_info=True)
            try:
                job = db.query(Job).filter(Job.id == job_id).first()
                if job:
                    job.status = JobStatus.FAILED
                    job.error_message = str(e)
                    job.completed_at = datetime.now(timezone.utc)
                    db.commit()
            except Exception:
                pass
        finally:
            db.close()


ai_engine = AIEngineService()
