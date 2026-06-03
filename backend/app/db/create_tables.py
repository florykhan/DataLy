"""Dev script: python -m app.db.create_tables"""

from sqlalchemy import inspect

from app.db.base import Base
from app.db.session import engine
from app.models.dataset import Dataset  # noqa: F401
from app.models.job import Job  # noqa: F401
from app.models.user import User
from app.models.workspace import Workspace  # noqa: F401


def _ensure_auth_schema() -> None:
    """MVP dev helper — recreate auth tables if an older users schema is detected."""
    insp = inspect(engine)
    if not insp.has_table("users"):
        return

    columns = {col["name"] for col in insp.get_columns("users")}
    required = {"username", "email", "hashed_psw", "is_email_verified"}
    if required.issubset(columns):
        return

    print("Detected outdated users schema — recreating users/workspaces tables.")
    Workspace.__table__.drop(engine, checkfirst=True)
    User.__table__.drop(engine, checkfirst=True)


def init_db() -> None:
    _ensure_auth_schema()
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("Database tables created.")
