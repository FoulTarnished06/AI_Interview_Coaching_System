from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (registers tables)
from .config import get_settings
from .db import upgrade_schema
from .routers import meta, sessions
from .services import speech, voice


@asynccontextmanager
async def lifespan(_: FastAPI):
    upgrade_schema()
    speech.warm_up()
    voice.warm_up()
    yield


app = FastAPI(title="AI Interview Coach API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[get_settings().frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(meta.router)
app.include_router(sessions.router)
