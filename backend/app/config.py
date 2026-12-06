import secrets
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

    # Image model for AI-generated interviewer photos (needs OPENAI_API_KEY)
    image_model: str = "gpt-image-2.5-flare"

    # Login tokens are signed with this. Leave empty to generate one automatically (saved in backend/.secret_key).
    jwt_secret: str = ""
    # Set to true when the app is served over https, so the login cookie is only sent securely.
    cookie_secure: bool = False

    # Load the speech models in the background at startup (turned off in tests)
    warm_up_models: bool = True
    log_level: str = "INFO"

    @property
    def secret_key(self) -> str:
        if self.jwt_secret.strip():
            return self.jwt_secret.strip()
        path = BACKEND_DIR / ".secret_key"
        if not path.exists():
            path.write_text(secrets.token_urlsafe(48), encoding="utf-8")
        return path.read_text(encoding="utf-8").strip()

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
