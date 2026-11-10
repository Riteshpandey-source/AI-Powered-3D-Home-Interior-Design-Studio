import uuid
from typing import Optional
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=True, index=True)
    task_type = Column(String(64), nullable=False, index=True)
    status = Column(String(32), nullable=False, default="queued", index=True)
    progress_pct = Column(Integer, default=0, nullable=False)
    input_image_path = Column(String(512), nullable=True)
    mask_image_path = Column(String(512), nullable=True)
    output_image_path = Column(String(512), nullable=True)
    output_3d_path = Column(String(512), nullable=True)
    parameters = Column(JSON, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    user = relationship("User", back_populates="jobs")
    project = relationship("Project", back_populates="jobs")

    @property
    def provider(self) -> Optional[str]:
        """Convenience property extracting provider attribution from parameters."""
        if self.parameters and isinstance(self.parameters, dict):
            return self.parameters.get("provider")
        return None
