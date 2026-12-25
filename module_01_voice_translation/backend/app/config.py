from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "JARVIS Voice Translation API"
    app_env: str = "development"
    log_level: str = "INFO"

    database_url: str = "sqlite:///./jarvis_voice.db"
    frontend_origin: str = "http://localhost:5173"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    max_audio_size_mb: int = 20
    max_audio_duration_seconds: int = 120

    stt_provider: str = "mock"
    translation_provider: str = "mock"

    openai_api_key: str = ""
    google_translate_api_key: str = ""

    @property
    def cors_origins(self) -> list[str]:
        origins = {origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()}
        if self.frontend_origin.strip():
            origins.add(self.frontend_origin.strip())
        return sorted(origins)

    @property
    def max_audio_bytes(self) -> int:
        return self.max_audio_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
