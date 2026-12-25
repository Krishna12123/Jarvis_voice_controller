from pathlib import Path

import httpx

from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


def transcribe_hindi(audio_path: str) -> str:
    """Return the Hindi transcript from the supplied audio file path.

    Supports:
    - ``openai``: calls OpenAI Whisper API (configured for Hindi ``hi``) when ``OPENAI_API_KEY`` is set.
    - ``mock`` (default): returns a deterministic Hindi sample transcript for local development/testing.
    """
    path = Path(audio_path)
    if not path.is_file() or path.stat().st_size == 0:
        raise ValueError("Audio file is missing or empty.")

    provider = settings.stt_provider.lower().strip()

    if provider == "openai" and settings.openai_api_key:
        return _transcribe_with_openai(path)

    if provider != "mock":
        logger.warning("STT provider '%s' is not configured; using mock transcriber.", provider)

    return "भावना को फोन लगाओ"


def _transcribe_with_openai(audio_path: Path) -> str:
    with audio_path.open("rb") as audio_file:
        response = httpx.post(
            "https://api.openai.com/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {settings.openai_api_key}"},
            data={"model": "whisper-1", "language": "hi"},
            files={"file": (audio_path.name, audio_file)},
            timeout=60.0,
        )
    response.raise_for_status()
    payload = response.json()
    transcript = str(payload.get("text", "")).strip()
    if not transcript:
        raise ValueError("No speech was recognized.")
    return transcript
