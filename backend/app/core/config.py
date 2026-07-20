from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "TeamForge AI"
    debug: bool = False

    database_url: str

    @field_validator("database_url", mode="before")
    @classmethod
    def fix_database_url(cls, v: str) -> str:
        if isinstance(v, str):
            v_strip = v.strip()
            # If the protocol is missing or malformed (like "/postgres:...")
            if v_strip.startswith("/"):
                return "postgresql://" + v_strip.lstrip("/")
            elif not v_strip.startswith("postgresql://") and not v_strip.startswith("postgres://"):
                return "postgresql://" + v_strip
            return v_strip
        return v

    openai_api_key: str

    openai_model: str = "gpt-4.1-mini"
    openai_timeout_seconds: float = 30.0
    openai_max_retries: int = 2

    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    cors_origins: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
