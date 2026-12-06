from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from ..models import User
from ..services import voice
from ..services.auth import AttemptLimiter, optional_user

from ..llm.registry import list_models

router = APIRouter(prefix="/api", tags=["meta"])

FIELDS = [
    "Software Engineering", "Web Development", "Data Science", "AI / Machine Learning",
    "Cloud / DevOps", "Cybersecurity", "Product Management", "Business Analyst",
    "UI / UX Design", "Marketing", "Finance", "Human Resources",
]
COMPANIES = [
    "Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix", "Adobe", "Salesforce",
    "TCS", "Infosys", "Wipro", "Accenture", "Deloitte", "Flipkart", "Zomato", "A startup",
]
ROUND_TYPES = ["Mixed", "HR", "Technical", "Behavioural"]
DIFFICULTIES = ["Easy", "Medium", "Hard"]


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/options")
def options():
    return {"fields": FIELDS, "companies": COMPANIES, "round_types": ROUND_TYPES,
            "difficulties": DIFFICULTIES}


class SpeakRequest(BaseModel):
    text: str = Field(min_length=1, max_length=800)
    persona: str = Field(default="asha", pattern="^(asha|arjun)$")


@router.get("/voice")
def voice_status():
    return {"engines": voice.engines(), "personas": list(voice.PERSONAS)}


# Visitors who are not logged in (the landing page samples) get the free local voice, a few lines at a time.
_public_voice = AttemptLimiter(limit=40, window_sec=600)


@router.post("/speak")
async def speak(body: SpeakRequest, request: Request, user: User | None = Depends(optional_user)):
    """The interviewer's voice for one line. 503 means: use the browser's own voice."""
    if user is None:
        ip = request.client.host if request.client else "unknown"
        if _public_voice.blocked(ip):
            raise HTTPException(429, "Too many voice requests. Log in or try again in a few minutes.")
        _public_voice.fail(ip)  # counts the request
    try:
        audio, mime, engine = await run_in_threadpool(voice.synthesise, body.text, body.persona, user is not None)
    except voice.VoiceError as exc:
        raise HTTPException(503, f"No natural voice available: {exc}") from exc
    return Response(audio, media_type=mime, headers={"X-Voice-Engine": engine, "Cache-Control": "private, max-age=86400"})


@router.get("/models")
def models():
    return list_models()
