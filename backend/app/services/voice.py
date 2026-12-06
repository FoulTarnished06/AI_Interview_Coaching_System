"""Text to speech for the interviewer.

Engines, best first:
  1. OpenAI gpt-4o-mini-tts, when OPENAI_API_KEY is set (very natural, costs a little credit)
  2. Kokoro, a free voice model that runs on this computer (natural, offline)
If both fail, the API says so and the browser falls back to its own most natural voice.
Every line is cached on disk, so a question is only ever synthesised once.
"""

import hashlib
import io
import threading
import urllib.request
from pathlib import Path

from ..config import BACKEND_DIR, get_settings

CACHE_DIR = BACKEND_DIR / ".cache" / "tts"
KOKORO_DIR = BACKEND_DIR / "models" / "kokoro"
KOKORO_FILES = {
    "kokoro-v1.0.onnx": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx",
    "voices-v1.0.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
}

# The two interviewers and the voice each engine uses for them.
PERSONAS = {
    "asha": {"openai": "coral", "kokoro": "af_heart"},
    "arjun": {"openai": "ash", "kokoro": "am_michael"},
}
OPENAI_STYLE = (
    "You are a friendly, professional job interviewer on a video call. Speak naturally and warmly, "
    "at a calm conversational pace, with small natural pauses. Sound human, not like an announcer."
)

_kokoro = None
_kokoro_lock = threading.Lock()


class VoiceError(Exception):
    pass


def _cache_path(engine: str, persona: str, text: str, ext: str) -> Path:
    key = hashlib.sha256(f"{engine}|{persona}|{text}".encode()).hexdigest()[:32]
    return CACHE_DIR / f"{key}.{ext}"


def _openai(text: str, persona: str) -> bytes:
    import openai

    client = openai.OpenAI(api_key=get_settings().openai_api_key, timeout=60)
    response = client.audio.speech.create(
        model="gpt-4o-mini-tts", voice=PERSONAS[persona]["openai"], input=text,
        instructions=OPENAI_STYLE, response_format="mp3",
    )
    return response.read()


def _ensure_kokoro_files() -> None:
    KOKORO_DIR.mkdir(parents=True, exist_ok=True)
    for name, url in KOKORO_FILES.items():
        target = KOKORO_DIR / name
        if target.exists() and target.stat().st_size > 0:
            continue
        partial = target.with_suffix(target.suffix + ".part")
        urllib.request.urlretrieve(url, partial)  # official release of the kokoro-onnx project
        partial.replace(target)


def _get_kokoro():
    global _kokoro
    with _kokoro_lock:
        if _kokoro is None:
            from kokoro_onnx import Kokoro

            _ensure_kokoro_files()
            _kokoro = Kokoro(str(KOKORO_DIR / "kokoro-v1.0.onnx"), str(KOKORO_DIR / "voices-v1.0.bin"))
        return _kokoro


def _kokoro_tts(text: str, persona: str) -> bytes:
    import soundfile as sf

    samples, rate = _get_kokoro().create(text, voice=PERSONAS[persona]["kokoro"], speed=0.98, lang="en-us")
    buf = io.BytesIO()
    sf.write(buf, samples, rate, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def warm_up() -> None:
    """Prepare the local voice in the background, so the first question isn't slow."""
    if get_settings().tts_engine in ("auto", "kokoro"):
        threading.Thread(target=lambda: _safe(_get_kokoro), daemon=True).start()


def _safe(fn):
    try:
        fn()
    except Exception:  # noqa: BLE001  (warm-up failures are reported on first real use)
        pass


def engines() -> list[str]:
    s = get_settings()
    order = []
    if s.tts_engine in ("auto", "openai") and s.openai_api_key:
        order.append("openai")
    if s.tts_engine in ("auto", "kokoro"):
        order.append("kokoro")
    return order


def synthesise(text: str, persona: str, allow_paid: bool = True) -> tuple[bytes, str, str]:
    """Returns (audio bytes, mime type, engine used)."""
    if persona not in PERSONAS:
        persona = "asha"
    text = " ".join(text.split())
    errors = []
    for engine in [e for e in engines() if allow_paid or e != "openai"]:
        ext, mime = ("mp3", "audio/mpeg") if engine == "openai" else ("wav", "audio/wav")
        path = _cache_path(engine, persona, text, ext)
        if path.exists():
            return path.read_bytes(), mime, engine
        try:
            audio = _openai(text, persona) if engine == "openai" else _kokoro_tts(text, persona)
        except Exception as exc:  # noqa: BLE001  (try the next engine)
            errors.append(f"{engine}: {exc}")
            continue
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        path.write_bytes(audio)
        return audio, mime, engine
    raise VoiceError("; ".join(errors) or "No voice engine is turned on.")
