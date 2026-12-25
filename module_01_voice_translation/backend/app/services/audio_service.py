import os
import tempfile
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import Settings
from app.database.repository import save_translation
from app.services.command_parser.command_parser import parse_command
from app.services.speech.transcriber import transcribe_hindi
from app.services.translation.translator import translate_to_english
from app.utils.logger import get_logger

logger = get_logger(__name__)

ALLOWED_EXTENSIONS = {".webm", ".wav", ".mp3", ".m4a", ".ogg", ".flac"}
ALLOWED_MIME_PREFIXES = ("audio/", "video/webm", "application/octet-stream")


class AudioService:
    """Coordinates audio validation, safe temp storage, transcription, translation, and DB persistence."""

    def __init__(self, settings: Settings) -> None:
        self.max_bytes = settings.max_audio_bytes
        self.max_duration_seconds = settings.max_audio_duration_seconds

    async def validate_and_save_temp(self, upload: UploadFile) -> str:
        filename = upload.filename or "voice.webm"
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

        estimated_duration = self.estimate_duration_seconds(audio_bytes)
        if estimated_duration > self.max_duration_seconds:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Audio exceeds maximum allowed duration of {self.max_duration_seconds} seconds.",
            )

        fd, temp_path = tempfile.mkstemp(prefix="jarvis_audio_", suffix=extension)
        try:
            with os.fdopen(fd, "wb") as tmp_file:
                tmp_file.write(audio_bytes)
        except OSError:
            if os.path.exists(temp_path):
                os.unlink(temp_path)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to stage uploaded audio for processing.",
            )

        return temp_path

    @staticmethod
    def cleanup_temp(temp_path: str | None) -> None:
        if temp_path and os.path.exists(temp_path):
            try:
                os.unlink(temp_path)
            except OSError:
                logger.warning("Failed to remove temporary audio file.")

    @staticmethod
    def estimate_duration_seconds(audio_bytes: bytes) -> float:
        if not audio_bytes:
            return 0.0
        # Rough conservative estimate for compressed speech audio (~16 KB/s).
        return round(len(audio_bytes) / 16000.0, 2)


def process_voice(audio_path: str, db: Session) -> dict:
    """Run Hindi STT -> English translation -> SQLite save -> command parsing."""
    try:
        hindi_text = transcribe_hindi(audio_path)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Speech transcription failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Speech transcription service failed.",
        ) from exc

    if not hindi_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No speech was recognized.",
        )

    try:
        english_text = translate_to_english(hindi_text)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Translation failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation service failed.",
        ) from exc

    if not english_text.strip():
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation returned empty text.",
        )

    try:
        record = save_translation(
            db=db,
            original_text=hindi_text,
            translated_text=english_text,
            source_language="hi",
            target_language="en",
            status="translated",
        )
    except SQLAlchemyError as exc:
        logger.error("Database save failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save translation record to database.",
        ) from exc

    command = parse_command(english_text)
    if command.intent == "make_call":
        logger.info(
            "Parsed intent=make_call entities=%s status=%s (preview only; no phone agent attached).",
            command.entities,
            command.status,
        )

    return {
        "status": "success",
        "translation_id": record.id,
        "original_text": record.original_text,
        "translated_text": record.translated_text,
        "source_language": record.source_language,
        "target_language": record.target_language,
        "command": command,
    }
