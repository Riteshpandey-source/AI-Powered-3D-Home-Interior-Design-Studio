from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field, ConfigDict


class JobTaskType(str, Enum):
    REDESIGN_INTERIOR = "redesign_interior"
    EDIT_DESIGN = "edit_design"
    REDESIGN_EXTERIOR = "redesign_exterior"
    REMOVE_OBJECT = "remove_object"
    ENHANCE_IMAGE = "enhance_image"
    SKETCH_TO_RENDER = "sketch_to_render"
    VIRTUAL_STAGING = "virtual_staging"
    GENERATE_3D = "generate_3d"


class JobStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class JobCreate(BaseModel):
    task_type: JobTaskType
    project_id: Optional[int] = None
    parameters: Optional[Dict[str, Any]] = None


class JobStatusUpdate(BaseModel):
    status: JobStatus
    progress_pct: Optional[int] = Field(None, ge=0, le=100)
    output_image_path: Optional[str] = None
    output_3d_path: Optional[str] = None
    error_message: Optional[str] = None


class JobOut(BaseModel):
    id: str
    user_id: Optional[int] = None
    project_id: Optional[int] = None
    task_type: str
    status: str
    progress_pct: int
    provider: Optional[str] = None
    input_image_path: Optional[str] = None
    mask_image_path: Optional[str] = None
    output_image_path: Optional[str] = None
    output_3d_path: Optional[str] = None
    parameters: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class JobList(BaseModel):
    total: int
    jobs: List[JobOut]


# Specialized AI input validation schemas
class RedesignRoomParams(BaseModel):
    room_type: str = Field("Living Room", description="Type of room e.g. Bedroom, Living Room, Kitchen")
    style: str = Field("Modern Minimalist", description="Aesthetic style e.g. Japandi, Scandinavian")
    prompt: Optional[str] = Field(None, max_length=4000, description="Optional custom text prompt")
    strength: float = Field(0.75, ge=0.1, le=1.0, description="Transformation strength")
    seed: Optional[int] = Field(None, description="Random seed for reproducibility")
    quality: str = Field("standard", description="standard (1024px), professional (2K), ultra (4K)")


class RedesignExteriorParams(BaseModel):
    house_style: str = Field("Modern Villa", description="Target exterior architecture")
    environment: str = Field("Sunny Daylight", description="Lighting / atmosphere")
    prompt: Optional[str] = Field(None, max_length=4000)
    strength: float = Field(0.75, ge=0.1, le=1.0)


class RemoveObjectParams(BaseModel):
    mode: str = Field("clean_erase", description="clean_erase or replace")
    replacement_prompt: Optional[str] = Field(None, max_length=4000)


class EnhanceImageParams(BaseModel):
    scale_factor: int = Field(2, ge=2, le=4, description="Upscale multiplier 2x or 4x")
    denoise: bool = True
    sharpen: bool = True


class SketchToRenderParams(BaseModel):
    render_style: str = Field("Photorealistic Interior", description="Rendering style")
    room_type: str = Field("Living Room")
    prompt: Optional[str] = Field(None, max_length=4000)


class Generate3DParams(BaseModel):
    prompt: Optional[str] = Field(None, max_length=4000)
    format: str = Field("glb", description="Desired output format: glb, obj")


class EditDesignParams(BaseModel):
    parent_job_id: str = Field(..., description="ID of the previous design version to edit from")
    instruction: str = Field(..., min_length=2, max_length=4000, description="Natural language edit instruction")
    edit_type: Optional[str] = Field("custom", description="Category e.g. color_change, add_furniture, etc.")
    strength: float = Field(0.60, ge=0.1, le=1.0, description="Transformation strength")
    quality: str = Field("standard", description="standard (1024px), professional (2K), ultra (4K)")


class DesignVersionOut(BaseModel):
    version_id: str
    version_index: int
    version_label: str
    parent_version_id: Optional[str] = None
    edit_instruction: Optional[str] = None
    edit_type: Optional[str] = None
    image_url: Optional[str] = None
    original_image_url: Optional[str] = None
    provider: Optional[str] = None
    status: str
    created_at: datetime
    quality: Optional[str] = None


class DesignVersionList(BaseModel):
    root_job_id: str
    active_version_id: str
    total_versions: int
    versions: List[DesignVersionOut]

