"""Test setup: a throwaway SQLite database, no model downloads, and a fixed login secret."""

import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="coach-tests-"))
os.environ["DATABASE_URL"] = f"sqlite:///{(_tmp / 'test.db').as_posix()}"
os.environ["WARM_UP_MODELS"] = "false"
os.environ["JWT_SECRET"] = "test-secret-not-for-real-use-0123456789abcdef"
os.environ["OPENAI_API_KEY"] = ""
os.environ["TTS_ENGINE"] = "browser"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.services.auth import login_limiter  # noqa: E402


@pytest.fixture()
def client():
    login_limiter._fails.clear()
    with TestClient(app) as c:
        yield c


_count = 0


def make_user(client: TestClient, name: str = "Test User") -> dict:
    """Registers a fresh account; the client keeps its login cookie."""
    global _count
    _count += 1
    email = f"user{_count}@example.com"
    r = client.post("/api/auth/register", json={"name": name, "email": email, "password": "correct horse 1"})
    assert r.status_code == 201, r.text
    return {"email": email, "password": "correct horse 1", **r.json()}


@pytest.fixture()
def user(client):
    return make_user(client)


def new_session(client: TestClient, **extra) -> dict:
    body = {"field": "Software Engineering", "company": "Google", "round_type": "Mixed",
            "difficulty": "Medium", "model_id": "demo", "question_count": 3, **extra}
    r = client.post("/api/sessions", json=body)
    assert r.status_code == 201, r.text
    return r.json()
