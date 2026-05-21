"""
Dev script: python -m app.db.create_tables
"""
from app.db.session import engine, Base

from app.models.user import User
from app.models.workspace import Workspace
from app.models.dataset import Dataset

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("Tables created")

if __name__ == "__main__":
    create_tables()
    print("Tables created (if models are defined).")
