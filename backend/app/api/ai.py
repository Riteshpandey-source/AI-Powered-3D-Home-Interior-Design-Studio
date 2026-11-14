import json
from typing import Optional
from fastapi import (
    APIRouter, Depends, HTTPException, status, UploadFile, File, Form, BackgroundTasks
)
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db, SessionLocal
from app.api.deps import get_optional_user, validate_image_upload
from app.models.user import User
from app.models.job import Job
from app.schemas.job import (
    JobOut, JobTaskType, JobStatus,
    RedesignRoomParams, RedesignExteriorParams, RemoveObjectParams,
    EnhanceImageParams, SketchToRenderParams, Generate3DParams
)
from app.services.ai_engine import ai_engine
from app.core.rate_limit import ai_generation_limiter

router = APIRouter(prefix="/ai", tags=["AI Inference Tasks"])


@router.get("/capabilities")
def get_capabilities():
    """Report hardware readiness and configured model metadata."""
    return ai_engine.get_capabilities()


@router.post(
    "/redesign-room",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def redesign_room(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(..., description="Base photo of the room"),
    room_type: str = Form("Living Room"),
    style: str = Form("Modern Minimalist"),
    prompt: Optional[str] = Form(None),
    strength: float = Form(0.75),
    seed: Optional[int] = Form(None),
    quality: str = Form("standard"),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Transform room interiors with AI.
    Uploads base image, queues background inference job, returns Job ID.
    """
    validate_image_upload(image)
    image_bytes = await image.read()
    if len(image_bytes) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum size of {settings.MAX_UPLOAD_SIZE_BYTES // (1024*1024)}MB"
        )
    
    input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "room.png", "room")
    
    params = RedesignRoomParams(
        room_type=room_type,
        style=style,
        prompt=prompt,
        strength=strength,
        seed=seed,
        quality=quality
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.REDESIGN_INTERIOR.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.post(
    "/redesign-exterior",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def redesign_exterior(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(..., description="Base facade or exterior photo"),
    house_style: str = Form("Modern Villa"),
    environment: str = Form("Sunny Daylight"),
    prompt: Optional[str] = Form(None),
    strength: float = Form(0.75),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Reimagine house exterior and landscape.
    """
    validate_image_upload(image)
    image_bytes = await image.read()
    if len(image_bytes) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image exceeds maximum size of {settings.MAX_UPLOAD_SIZE_BYTES // (1024*1024)}MB"
        )

    input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "exterior.png", "exterior")
    params = RedesignExteriorParams(
        house_style=house_style,
        environment=environment,
        prompt=prompt,
        strength=strength
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.REDESIGN_EXTERIOR.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.post(
    "/remove-object",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def remove_object(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(..., description="Original image"),
    mask: UploadFile = File(..., description="Mask canvas image highlighting objects to remove"),
    mode: str = Form("clean_erase"),
    replacement_prompt: Optional[str] = Form(None),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Remove furniture or unwanted objects via high-speed inpainting (Magic Wand).
    """
    validate_image_upload(image)
    validate_image_upload(mask)

    image_bytes = await image.read()
    mask_bytes = await mask.read()

    input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "img.png", "inpaint_base")
    mask_path = await ai_engine.save_uploaded_file(mask_bytes, mask.filename or "mask.png", "inpaint_mask")

    params = RemoveObjectParams(
        mode=mode,
        replacement_prompt=replacement_prompt
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.REMOVE_OBJECT.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        mask_image_path=mask_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.post(
    "/enhance-image",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def enhance_image(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(..., description="Photo to enhance/upscale"),
    scale_factor: int = Form(2),
    denoise: bool = Form(True),
    sharpen: bool = Form(True),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Enhance, sharpen, and upscale image 2x or 4x (Resizer AI).
    """
    validate_image_upload(image)
    image_bytes = await image.read()

    input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "enhance.png", "enhance")
    params = EnhanceImageParams(
        scale_factor=scale_factor,
        denoise=denoise,
        sharpen=sharpen
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.ENHANCE_IMAGE.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.post(
    "/sketch-to-render",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def sketch_to_render(
    background_tasks: BackgroundTasks,
    image: UploadFile = File(..., description="Hand sketch or CAD line drawing"),
    render_style: str = Form("Photorealistic Interior"),
    room_type: str = Form("Living Room"),
    prompt: Optional[str] = Form(None),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Render hand-drawn sketches or CAD outlines into photorealistic 3D visualization.
    """
    validate_image_upload(image)
    image_bytes = await image.read()

    input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "sketch.png", "sketch")
    params = SketchToRenderParams(
        render_style=render_style,
        room_type=room_type,
        prompt=prompt
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.SKETCH_TO_RENDER.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.post(
    "/generate-3d",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def generate_3d(
    background_tasks: BackgroundTasks,
    image: Optional[UploadFile] = File(None, description="Optional reference image"),
    prompt: Optional[str] = Form(None, description="Prompt describing 3D object"),
    format: str = Form("glb", description="Desired format: glb, obj"),
    project_id: Optional[int] = Form(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Generate 3D model asset (GLB/OBJ) from single image or prompt.
    """
    if not image and not prompt:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must provide either a reference image or a text prompt"
        )
    
    input_path = None
    if image:
        validate_image_upload(image)
        image_bytes = await image.read()
        input_path = await ai_engine.save_uploaded_file(image_bytes, image.filename or "ref3d.png", "ref3d")

    params = Generate3DParams(
        prompt=prompt,
        format=format
    ).model_dump()

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=project_id,
        task_type=JobTaskType.GENERATE_3D.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=input_path,
        parameters=params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job
