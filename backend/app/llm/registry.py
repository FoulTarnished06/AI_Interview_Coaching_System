import json
from pathlib import Path

from ..config import get_settings
from .base import LLMError, LLMProvider
from .providers import build_provider

_CATALOG = json.loads((Path(__file__).parent / "models.json").read_text(encoding="utf-8"))


def _provider_ready(provider: str) -> bool:
    s = get_settings()
    return {
        "demo": True,
        "openai": bool(s.openai_api_key),
        "gemini": bool(s.gemini_api_key),
        "groq": bool(s.groq_api_key),
        "anthropic": bool(s.anthropic_api_key),
        "ollama": s.ollama_enabled,
    }.get(provider, False)


def list_models() -> list[dict]:
    return [{**m, "available": _provider_ready(m["provider"])} for m in _CATALOG]


def get_provider(model_id: str) -> LLMProvider:
    entry = next((m for m in _CATALOG if m["id"] == model_id), None)
    if entry is None:
        raise LLMError(f"Unknown model '{model_id}'.")
    if not _provider_ready(entry["provider"]):
        raise LLMError(f"{entry['label']} is not set up. Add its API key to backend/.env.")
    return build_provider(entry["provider"], entry["model"], get_settings())
