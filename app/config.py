from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Runtime configuration. Secrets are read only on the server."""

    LLM_BASE_URL: str = "https://openrouter.ai/api/v1"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "openrouter/free"
    SYSTEM_PROMPT: str = ""
    APP_ENV: str = "development"
    LLM_HTTP_REFERER: str = ""
    LLM_APP_TITLE: str = "DooDuang"
    MAX_MESSAGE_CHARS: int = 4000
    MAX_HISTORY_MESSAGES: int = 12
    EPHEMERIS_PATH: str = str(BASE_DIR / "data" / "ephemeris" / "de421.bsp")

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )


settings = Settings()
