from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from ..config import get_settings
from ..models import User
from ..services import photos
from ..services.auth import current_user

router = APIRouter(prefix="/api/interviewers", tags=["interviewers"])
PERSONAS = ("asha", "arjun")


def _check(persona: str) -> str:
    if persona not in PERSONAS:
        raise HTTPException(404, "Unknown interviewer.")
    return persona


@router.get("")
def status(user: User = Depends(current_user)):
    return {
        "can_generate": bool(get_settings().openai_api_key),
        "photos": {p: photos.find(user.id, p) is not None for p in PERSONAS},
    }


@router.get("/{persona}/photo")
def get_photo(persona: str, user: User = Depends(current_user)):
    path = photos.find(user.id, _check(persona))
    if path is None:
        raise HTTPException(404, "No photo yet.")
    return FileResponse(path, headers={"Cache-Control": "private, no-cache"})


@router.post("/{persona}/photo/generate", status_code=201)
async def generate_photo(persona: str, user: User = Depends(current_user)):
    try:
        await run_in_threadpool(photos.generate, user.id, _check(persona))
    except photos.PhotoError as exc:
        raise HTTPException(400, str(exc)) from exc
    return {"ok": True}


@router.post("/{persona}/photo", status_code=201)
async def upload_photo(persona: str, image: UploadFile = File(...), user: User = Depends(current_user)):
    data = await image.read(photos.MAX_BYTES + 1)
    try:
        photos.save(user.id, _check(persona), data)
    except photos.PhotoError as exc:
        raise HTTPException(400, str(exc)) from exc
    return {"ok": True}


@router.delete("/{persona}/photo", status_code=204)
def delete_photo(persona: str, user: User = Depends(current_user)):
    photos.remove(user.id, _check(persona))
