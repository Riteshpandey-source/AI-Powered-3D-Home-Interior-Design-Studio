import os
import json
from typing import Optional, List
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
    EnhanceImageParams, SketchToRenderParams, Generate3DParams,
    EditDesignParams, DesignVersionOut, DesignVersionList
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


@router.post(
    "/edit-design",
    response_model=JobOut,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(ai_generation_limiter)]
)
async def edit_design(
    background_tasks: BackgroundTasks,
    parent_job_id: str = Form(..., description="ID of the previous design version to refine"),
    instruction: str = Form(..., description="Natural language edit instructions"),
    edit_type: Optional[str] = Form("custom", description="Optional edit category tag"),
    strength: float = Form(0.60),
    quality: str = Form("standard"),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Refine and iteratively edit an existing interior design generation using natural language.
    Does not require re-uploading original room image; creates a new design version in the version tree.
    """
    parent_job = db.query(Job).filter(Job.id == parent_job_id).first()
    if not parent_job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Parent design version '{parent_job_id}' not found"
        )

    # Guest session security & isolation
    if parent_job.user_id:
        if not current_user or current_user.id != parent_job.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to modify this design version"
            )

    if parent_job.status != JobStatus.COMPLETED.value or not parent_job.output_image_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Parent design version has not completed generation yet"
        )

    parent_params = parent_job.parameters or {}

    # Trace root job and compute version index
    root_job_id = parent_params.get("root_job_id") or parent_job.id
    prev_version_idx = parent_params.get("version_index", 1)
    new_version_idx = prev_version_idx + 1

    # Extract room type and style from parent
    room_type = parent_params.get("room_type", "Living Room")
    style = parent_params.get("style", "Modern Minimalist")
    orig_input = parent_job.input_image_path

    # Construct clean version label
    clean_instr = instruction.strip()
    label_suffix = clean_instr if len(clean_instr) <= 28 else clean_instr[:25] + "..."
    version_label = f"Version {new_version_idx}: {label_suffix}"

    edit_params = EditDesignParams(
        parent_job_id=parent_job.id,
        instruction=clean_instr,
        edit_type=edit_type,
        strength=strength,
        quality=quality
    ).model_dump()

    job_params = {
        **edit_params,
        "root_job_id": root_job_id,
        "parent_image_path": parent_job.output_image_path,
        "version_index": new_version_idx,
        "version_label": version_label,
        "room_type": room_type,
        "style": style
    }

    job = Job(
        user_id=current_user.id if current_user else None,
        project_id=parent_job.project_id,
        task_type=JobTaskType.EDIT_DESIGN.value,
        status=JobStatus.QUEUED.value,
        progress_pct=0,
        input_image_path=orig_input,
        parameters=job_params
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(ai_engine.process_job_async, job.id, SessionLocal)
    return job


@router.get(
    "/design-versions/{job_id}",
    response_model=DesignVersionList
)
def get_design_versions(
    job_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Retrieve full version history and lineage for any design job in the tree.
    Enforces strict guest ownership isolation.
    """
    target_job = db.query(Job).filter(Job.id == job_id).first()
    if not target_job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Design job '{job_id}' not found"
        )

    # Guest session security & isolation
    if target_job.user_id:
        if not current_user or current_user.id != target_job.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this design version tree"
            )

    target_params = target_job.parameters or {}
    root_job_id = target_params.get("root_job_id") or target_job.id

    # Retrieve all jobs belonging to current user/guest
    query = db.query(Job)
    if target_job.user_id:
        query = query.filter(Job.user_id == target_job.user_id)
    else:
        query = query.filter(Job.user_id.is_(None))

    all_user_jobs = query.all()

    # Filter jobs in this lineage
    lineage_jobs = []
    for j in all_user_jobs:
        jp = j.parameters or {}
        if j.id == root_job_id or jp.get("root_job_id") == root_job_id or jp.get("parent_job_id") == root_job_id:
            lineage_jobs.append(j)

    # Sort by version_index then created_at
    def sort_key(j):
        p = j.parameters or {}
        return (p.get("version_index", 1), j.created_at)

    lineage_jobs.sort(key=sort_key)

    versions = []
    for idx, j in enumerate(lineage_jobs):
        p = j.parameters or {}
        v_idx = p.get("version_index", idx + 1)
        v_label = p.get("version_label") or (f"Version {v_idx}: Initial Design" if v_idx == 1 else f"Version {v_idx}: Edit")

        img_url = None
        if j.output_image_path:
            norm_path = j.output_image_path.replace("\\", "/").lstrip("/")
            img_url = f"/storage/{norm_path}" if not norm_path.startswith("storage/") else f"/{norm_path}"

        orig_url = None
        if j.input_image_path:
            norm_orig = j.input_image_path.replace("\\", "/").lstrip("/")
            orig_url = f"/storage/{norm_orig}" if not norm_orig.startswith("storage/") else f"/{norm_orig}"

        versions.append(
            DesignVersionOut(
                version_id=j.id,
                version_index=v_idx,
                version_label=v_label,
                parent_version_id=p.get("parent_job_id"),
                edit_instruction=p.get("instruction"),
                edit_type=p.get("edit_type"),
                image_url=img_url,
                original_image_url=orig_url,
                provider=p.get("provider") or j.provider,
                status=j.status,
                created_at=j.created_at,
                quality=p.get("quality")
            )
        )

    return DesignVersionList(
        root_job_id=root_job_id,
        active_version_id=job_id,
        total_versions=len(versions),
        versions=versions
    )

