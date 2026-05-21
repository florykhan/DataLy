from datetime import datetime

from pydantic import BaseModel


class JobSummary(BaseModel):
    id: str
    dataset_id: str
    job_type: str
    status: str
    created_at: datetime
    finished_at: datetime | None = None


class JobDetail(JobSummary):
    error_message: str | None = None
    started_at: datetime | None = None
