import httpx

from app.config import Settings
from app.services.audio_service import AudioService
from app.utils.logger import get_logger

logger = get_logger(__name__)


class SpeechService:
    """Speech-to-text service with pluggable provider support."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.provider = settings.stt_provider.lower().strip()

    async def transcribe(
        self,
        audio_bytes: bytes,
        filename: str,
        language: str = "auto",
    ) -> dict:
        duration_seconds = AudioService.estimate_duration_seconds(audio_bytes)

        if self.provider == "openai" and self.settings.openai_api_key:
            return await self._transcribe_openai(audio_bytes, filename, language, duration_seconds)

        if self.provider != "mock":
            logger.warning(
                "STT provider '%s' is not configured; falling back to mock transcription.",
                self.provider,
            )

        detected_lang = "en" if language == "auto" else language
        return {
            "transcript": f"Sample transcript from {filename} ({len(audio_bytes)} bytes received).",
            "language": detected_lang,
            "duration_seconds": duration_seconds,
            "provider": "mock",
        }

    async def _transcribe_openai(
        self,
        audio_bytes: bytes,
        filename: str,
        language: str,
        duration_seconds: float,
    ) -> dict:
        data: dict[str, str] = {"model": "whisper-1"}
        if language and language != "auto":
            data["language"] = language

        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {self.settings.openai_api_key}"},
                data=data,
                files={"file": (filename, audio_bytes)},
            )
            response.raise_for_status()
            payload = response.json()

        return {
            "transcript": payload.get("text", "").strip(),
            "language": language if language != "auto" else "en",
            "duration_seconds": duration_seconds,
            "provider": "openai",
        }
