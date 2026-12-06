import logging
import time
import uuid
from contextlib import asynccontextmanager
from logging.handlers import RotatingFileHandler

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import models  # noqa: F401  (registers tables)
from .config import BACKEND_DIR, get_settings
from .db import upgrade_schema
from .routers import auth, interviewers, meta, sessions
from .services import speech, voice


def setup_logging() -> None:
    """Logs to the console and to backend/logs/app.log (rotated at 2 MB, 5 files kept)."""
    log_dir = BACKEND_DIR / "logs"
    log_dir.mkdir(exist_ok=True)
    fmt = logging.Formatter("%(asctime)s %(levelname)-7s %(name)s: %(message)s")
    file_handler = RotatingFileHandler(log_dir / "app.log", maxBytes=2_000_000, backupCount=5, encoding="utf-8")
    file_handler.setFormatter(fmt)
    console = logging.StreamHandler()
    console.setFormatter(fmt)
    root = logging.getLogger("coach")
    root.setLevel(get_settings().log_level.upper())
    if not root.handlers:
        root.addHandler(file_handler)
        root.addHandler(console)


setup_logging()
log = logging.getLogger("coach.http")


@asynccontextmanager
async def lifespan(_: FastAPI):
    upgrade_schema()
    if get_settings().warm_up_models:
        speech.warm_up()
        voice.warm_up()
    log.info("Interview Coach API started")
    yield


app = FastAPI(title="AI Interview Coach API", version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """One log line per API request, with a short reference id that error messages also show."""
    ref = uuid.uuid4().hex[:8]
    request.state.ref = ref
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        log.exception("[%s] %s %s crashed", ref, request.method, request.url.path)
        return JSONResponse({"detail": f"Something went wrong on the server. Reference: {ref}"}, status_code=500)
    ms = (time.perf_counter() - started) * 1000
    level = logging.WARNING if response.status_code >= 500 else logging.INFO
    if request.url.path.startswith("/api"):
        log.log(level, "[%s] %s %s -> %s in %.0f ms", ref, request.method, request.url.path, response.status_code, ms)
    response.headers["X-Request-Ref"] = ref
    return response


app.include_router(meta.router)
app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(interviewers.router)
