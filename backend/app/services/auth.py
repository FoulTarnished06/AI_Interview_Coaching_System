"""Passwords, login tokens and a simple limit on repeated login attempts."""

import base64
import hashlib
import threading
import time
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import get_db
from ..models import User

COOKIE_NAME = "coach_session"
TOKEN_DAYS = 7
ALGORITHM = "HS256"


def _prepare(password: str) -> bytes:
    # bcrypt only reads 72 bytes, so long passwords are hashed first to keep every character meaningful.
    return base64.b64encode(hashlib.sha256(password.encode("utf-8")).digest())


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_prepare(password), bcrypt.gensalt(rounds=12)).decode("ascii")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(_prepare(password), password_hash.encode("ascii"))
    except ValueError:
        return False


def create_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(days=TOKEN_DAYS)}
    return jwt.encode(payload, get_settings().secret_key, algorithm=ALGORITHM)


def read_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
    sub = payload.get("sub")
    return sub if isinstance(sub, str) else None


def set_login_cookie(response, user_id: str) -> None:
    response.set_cookie(
        COOKIE_NAME, create_token(user_id), max_age=TOKEN_DAYS * 86400, httponly=True,
        samesite="lax", secure=get_settings().cookie_secure, path="/",
    )


def clear_login_cookie(response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


def optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    token = request.cookies.get(COOKIE_NAME)
    user_id = read_token(token) if token else None
    return db.get(User, user_id) if user_id else None


def current_user(user: User | None = Depends(optional_user)) -> User:
    if user is None:
        raise HTTPException(401, "Log in to continue.")
    return user


class AttemptLimiter:
    """Blocks a key (an email or IP) after too many failures in a time window."""

    def __init__(self, limit: int = 5, window_sec: int = 300):
        self.limit, self.window = limit, window_sec
        self._fails: dict[str, list[float]] = {}
        self._lock = threading.Lock()

    def _recent(self, key: str) -> list[float]:
        cutoff = time.monotonic() - self.window
        fails = [t for t in self._fails.get(key, []) if t > cutoff]
        self._fails[key] = fails
        return fails

    def blocked(self, key: str) -> bool:
        with self._lock:
            return len(self._recent(key)) >= self.limit

    def fail(self, key: str) -> None:
        with self._lock:
            self._recent(key).append(time.monotonic())

    def reset(self, key: str) -> None:
        with self._lock:
            self._fails.pop(key, None)


login_limiter = AttemptLimiter()
