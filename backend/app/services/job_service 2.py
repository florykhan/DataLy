from sqlalchemy.orm import Session

from app.models.job import Job
from app.schemas.job import JobDetail, JobSummary


class JobService:
    @staticmethod
    def list_jobs(db: Session, dataset_id: str | None = None) -> list[JobSummary]:
        q = db.query(Job).order_by(Job.created_at.desc())
        if dataset_id:
            q = q.filter(Job.dataset_id == dataset_id)
        return [
            JobSummary(
                id=j.id,
                dataset_id=j.dataset_id,
                job_type=j.job_type,
                status=j.status,
                created_at=j.created_at,
                finished_at=j.finished_at,
            )
            for j in q.all()
        ]

    @staticmethod
    def get_job(db: Session, job_id: str) -> JobDetail | None:
        j = db.query(Job).filter(Job.id == job_id).first()
        if not j:
            return None
        return JobDetail(
            id=j.id,
            dataset_id=j.dataset_id,
            job_type=j.job_type,
            status=j.status,
            created_at=j.created_at,
            finished_at=j.finished_at,
            error_message=j.error_message,
            started_at=j.started_at,
        )
