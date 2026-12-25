from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.config import Settings

ALLOWED_EXTENSIONS = {".webm", ".wav", ".mp3", ".m4a", ".ogg", ".flac"}
ALLOWED_MIME_PREFIXES = ("audio/", "video/webm", "application/octet-stream")


class AudioService:
    """Validates and prepares uploaded audio payloads for transcription."""

    def __init__(self, settings: Settings) -> None:
        self.max_bytes = settings.max_audio_bytes

    async def validate_and_read(self, upload: UploadFile) -> tuple[bytes, str]:
        filename = upload.filename or "audio.webm"
        extension = Path(filename).suffix.lower() or ".webm"

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported audio format '{extension}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
            )

        content_type = (upload.content_type or "").lower()
        if content_type and not content_type.startswith(ALLOWED_MIME_PREFIXES):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported content type '{content_type}'.",
            )

        audio_bytes = await upload.read()
        if not audio_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded audio file is empty.",
            )

        if len(audio_bytes) > self.max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"Audio exceeds maximum allowed size of {self.max_bytes // (1024 * 1024)} MB.",
            )

        return audio_bytes, filename

    @staticmethod
    def estimate_duration_seconds(audio_bytes: bytes) -> float:
        # Rough fallback estimate (~16 KB/s for compressed speech audio).
        if not audio_bytes:
            return 0.0
        return round(max(0.5, len(audio_bytes) / 16000.0), 2)
