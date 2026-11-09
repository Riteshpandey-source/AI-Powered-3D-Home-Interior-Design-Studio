from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.deps import get_current_active_user, get_optional_user
from app.models.user import User
from app.models.job import Job
from app.schemas.job import JobOut, JobList, JobStatus

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("", response_model=JobList)
def list_jobs(
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by job status"),
    task_type: Optional[str] = Query(None, description="Filter by task type"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """List AI jobs created by the current user."""
    query = db.query(Job).filter(Job.user_id == current_user.id)
    if status_filter:
        query = query.filter(Job.status == status_filter)
    if task_type:
        query = query.filter(Job.task_type == task_type)
    
    total = query.count()
    jobs = query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()
    return JobList(total=total, jobs=jobs)


@router.get("/{job_id}", response_model=JobOut)
def get_job(
    job_id: str,
    optional_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """Retrieve current processing progress and result URLs for a specific job."""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    # If job has an assigned user, enforce ownership strictly
    if job.user_id is not None:
        if not optional_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication credentials were not provided to access this job",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if job.user_id != optional_user.id and not optional_user.is_superuser:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden to this job"
            )
    return job


@router.post("/{job_id}/cancel", response_model=JobOut)
def cancel_job(
    job_id: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Cancel a queued job before it starts processing."""
    job = db.query(Job).filter(Job.id == job_id, Job.user_id == current_user.id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )
    
    if job.status in [JobStatus.COMPLETED, JobStatus.FAILED, JobStatus.CANCELLED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel job in '{job.status}' state"
        )

    job.status = JobStatus.CANCELLED
    job.error_message = "Cancelled by user"
    db.commit()
    db.refresh(job)
    return job
