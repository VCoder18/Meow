import os

os.environ["DATABASE_URL"] = "sqlite:///./test_stagetrack.db"
os.environ["JWT_SECRET"] = "test-secret-not-used-in-production-and-long-enough"
os.environ["AUTO_CREATE"] = "0"
os.environ["ENVIRONMENT"] = "test"
os.environ["ADMIN_TOKEN"] = "test-admin-token"

import pytest
from fastapi.testclient import TestClient

from app.db import SessionLocal, engine
from app.main import app
from app.models import Base


@pytest.fixture()
def db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db):
    with TestClient(app) as test_client:
        yield test_client
