from fastapi import APIRouter, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from ..services import voice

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


@router.post("/speak")
async def speak(body: SpeakRequest):
    """The interviewer's voice for one line. 503 means: use the browser's own voice."""
    try:
        audio, mime, engine = await run_in_threadpool(voice.synthesise, body.text, body.persona)
    except voice.VoiceError as exc:
        raise HTTPException(503, f"No natural voice available: {exc}") from exc
    return Response(audio, media_type=mime, headers={"X-Voice-Engine": engine, "Cache-Control": "private, max-age=86400"})


@router.get("/models")
def models():
    return list_models()
