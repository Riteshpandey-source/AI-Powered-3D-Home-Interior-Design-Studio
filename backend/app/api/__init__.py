from fastapi import APIRouter
from app.api import auth, projects, jobs, ai

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(projects.router)
api_router.include_router(jobs.router)
api_router.include_router(ai.router)

__all__ = ["api_router"]
