"""AI-generated (or uploaded) interviewer photos, stored per user on disk."""

import base64
from pathlib import Path

from ..config import BACKEND_DIR, get_settings

MEDIA_DIR = BACKEND_DIR / "media" / "interviewers"
MAX_BYTES = 6 * 1024 * 1024
FALLBACK_MODELS = ["gpt-image-2"]

PROMPTS = {
    "asha": (
        "Photorealistic head-and-shoulders portrait of a friendly Indian woman in her early thirties, "
        "a hiring manager, dark hair tied back, wearing a deep ruby blazer over a cream top, soft natural "
        "smile, looking straight at the camera as if on a video call, soft even studio lighting, plain "
        "warm grey background, sharp focus, professional headshot."
    ),
    "arjun": (
        "Photorealistic head-and-shoulders portrait of a friendly Indian man in his mid thirties, a senior "
        "software engineer, short neat black hair, light stubble, wearing a navy blazer over a white shirt, "
        "calm confident smile, looking straight at the camera as if on a video call, soft even studio "
        "lighting, plain cool grey background, sharp focus, professional headshot."
    ),
}


class PhotoError(Exception):
    pass


def _dir(user_id: str) -> Path:
    return MEDIA_DIR / user_id


def find(user_id: str, persona: str) -> Path | None:
    for ext in ("png", "jpg", "webp"):
        path = _dir(user_id) / f"{persona}.{ext}"
        if path.exists():
            return path
    return None


def _image_type(data: bytes) -> str | None:
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def save(user_id: str, persona: str, data: bytes) -> Path:
    kind = _image_type(data)
    if kind is None:
        raise PhotoError("Upload a PNG, JPG or WebP image.")
    if len(data) > MAX_BYTES:
        raise PhotoError("That image is larger than 6 MB.")
    remove(user_id, persona)
    folder = _dir(user_id)
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{persona}.{kind}"
    path.write_bytes(data)
    return path


def remove(user_id: str, persona: str) -> None:
    for ext in ("png", "jpg", "webp"):
        (_dir(user_id) / f"{persona}.{ext}").unlink(missing_ok=True)


def generate(user_id: str, persona: str) -> Path:
    settings = get_settings()
    if not settings.openai_api_key:
        raise PhotoError("Generating a photo needs an OpenAI key in backend/.env. You can upload your own image instead.")
    import openai

    client = openai.OpenAI(api_key=settings.openai_api_key, timeout=180)
    last_error: Exception | None = None
    for model in [settings.image_model, *[m for m in FALLBACK_MODELS if m != settings.image_model]]:
        try:
            result = client.images.generate(model=model, prompt=PROMPTS[persona], size="1024x1024", n=1)
            b64 = result.data[0].b64_json if result.data else None
            if not b64:
                raise PhotoError("The image service returned no picture.")
            return save(user_id, persona, base64.b64decode(b64))
        except openai.NotFoundError as exc:  # model name not available on this account: try the next
            last_error = exc
        except openai.AuthenticationError as exc:
            raise PhotoError("The OpenAI key was rejected. Check backend/.env.") from exc
        except openai.RateLimitError as exc:
            raise PhotoError("OpenAI says the credit or rate limit is reached.") from exc
        except openai.APIError as exc:
            raise PhotoError(f"OpenAI could not make the image: {exc}") from exc
    raise PhotoError(f"No image model was available. Set IMAGE_MODEL in backend/.env. ({last_error})")
