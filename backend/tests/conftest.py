import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Test env before app imports
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ["KAFKA_ENABLED"] = "false"
os.environ["INLINE_PROCESSING"] = "true"
os.environ["SPARK_ENABLED"] = "false"
os.environ["DATA_LAKE_ROOT"] = "/tmp/dataly_test_lake"

import app.models  # noqa: F401 — register ORM tables
from app.db.base import Base
from app.db.session import get_db
from app.main import app

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

# Worker uses SessionLocal() — point it at the same in-memory DB as the API tests
import app.db.session as db_session

db_session.engine = engine
db_session.SessionLocal = TestingSessionLocal


@pytest.fixture
def client():
    return TestClient(app)
