"""Dev script: python -m app.db.create_tables"""

from app.db.base import Base
from app.db.session import engine
from app.models.dataset import Dataset  # noqa: F401
from app.models.job import Job  # noqa: F401
from app.models.user import User  # noqa: F401
from app.models.workspace import Workspace  # noqa: F401


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("Database tables created.")
