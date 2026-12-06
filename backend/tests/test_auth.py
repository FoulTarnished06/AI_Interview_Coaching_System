from fastapi.testclient import TestClient

from app.main import app
from tests.conftest import make_user, new_session


def test_register_logs_you_in(client, user):
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == user["email"]
    assert "password" not in me.text and "password_hash" not in me.text


def test_cookie_is_http_only(client):
    r = client.post("/api/auth/register", json={"name": "A", "email": "cookie@example.com", "password": "longenough1"})
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie


def test_duplicate_email_is_refused(client, user):
    r = client.post("/api/auth/register", json={"name": "B", "email": user["email"].upper(), "password": "another pass"})
    assert r.status_code == 409


def test_short_password_and_bad_email_are_refused(client):
    assert client.post("/api/auth/register", json={"name": "C", "email": "c@example.com", "password": "short"}).status_code == 422
    assert client.post("/api/auth/register", json={"name": "C", "email": "not-an-email", "password": "long enough"}).status_code == 422


def test_login_logout_and_wrong_password(client, user):
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/login", json={"email": user["email"], "password": "wrong password"}).status_code == 401
    r = client.post("/api/auth/login", json={"email": user["email"], "password": user["password"]})
    assert r.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_repeated_failures_are_blocked(client, user):
    client.post("/api/auth/logout")
    for _ in range(5):
        client.post("/api/auth/login", json={"email": user["email"], "password": "nope nope"})
    r = client.post("/api/auth/login", json={"email": user["email"], "password": user["password"]})
    assert r.status_code == 429


def test_protected_routes_need_login(client):
    for method, path in [("get", "/api/sessions"), ("post", "/api/sessions"), ("get", "/api/interviewers")]:
        assert getattr(client, method)(path).status_code == 401


def test_tampered_token_is_rejected(client, user):
    client.cookies.clear()
    client.cookies.set("coach_session", "not.a.valid.token")
    assert client.get("/api/auth/me").status_code == 401


def test_people_only_see_their_own_sessions(client, user):
    session = new_session(client)
    with TestClient(app) as other:
        make_user(other, "Someone Else")
        assert other.get(f"/api/sessions/{session['id']}").status_code == 404
        assert other.delete(f"/api/sessions/{session['id']}").status_code == 404
        assert all(s["id"] != session["id"] for s in other.get("/api/sessions").json())
    assert client.get(f"/api/sessions/{session['id']}").status_code == 200


def test_change_password(client, user):
    assert client.post("/api/auth/password", json={"current_password": "wrong", "new_password": "brand new pass"}).status_code == 400
    assert client.post("/api/auth/password", json={"current_password": user["password"], "new_password": "brand new pass"}).status_code == 204
    client.post("/api/auth/logout")
    assert client.post("/api/auth/login", json={"email": user["email"], "password": "brand new pass"}).status_code == 200
