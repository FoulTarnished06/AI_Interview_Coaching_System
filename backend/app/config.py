from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    database_url: str = ""

    openai_api_key: str = ""
    gemini_api_key: str = ""
    groq_api_key: str = ""
    anthropic_api_key: str = ""

    ollama_enabled: bool = False
    ollama_base_url: str = "http://localhost:11434/v1"

    frontend_origin: str = "http://localhost:5173"

    # Local speech-to-text model: tiny.en, base.en (default), small.en. Bigger is slower but more accurate.
    whisper_model: str = "base.en"

    # Interviewer voice: auto (OpenAI if a key is set, then the free local Kokoro voice), openai, kokoro or browser
    tts_engine: str = "auto"

    @property
    def sqlalchemy_url(self) -> str:
        url = self.database_url.strip()
        if not url:
            return f"sqlite:///{BACKEND_DIR / 'dev.db'}"
        # Neon gives "postgresql://..." or "postgres://..."; use the psycopg 3 driver.
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()
