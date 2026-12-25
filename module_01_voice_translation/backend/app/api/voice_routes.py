from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.config import Settings, get_settings
from app.schemas.voice_schema import (
    HealthResponse,
    TranscriptionResponse,
    TranslationRequest,
    TranslationResponse,
    VoiceProcessResponse,
)
from app.services.audio_service import AudioService
from app.services.speech_service import SpeechService
from app.services.translation_service import TranslationService
from app.utils.logger import get_logger

router = APIRouter(prefix="/api/v1/voice", tags=["Voice Translation"])
logger = get_logger(__name__)


@router.get("/health", response_model=HealthResponse)
async def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="module_01_voice_translation",
        stt_provider=settings.stt_provider,
        translation_provider=settings.translation_provider,
    )


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form(default="auto"),
    settings: Settings = Depends(get_settings),
) -> TranscriptionResponse:
    audio_service = AudioService(settings)
    speech_service = SpeechService(settings)

    audio_bytes, filename = await audio_service.validate_and_read(audio)
    logger.info("Transcribing '%s' (%d bytes, lang=%s)", filename, len(audio_bytes), language)
    result = await speech_service.transcribe(audio_bytes, filename, language=language)
    return TranscriptionResponse(**result)


@router.post("/translate", response_model=TranslationResponse)
async def translate_text(
    payload: TranslationRequest,
    settings: Settings = Depends(get_settings),
) -> TranslationResponse:
    translation_service = TranslationService(settings)
    logger.info(
        "Translating text (%d chars, %s -> %s)",
        len(payload.text),
        payload.source_language,
        payload.target_language,
    )
    result = await translation_service.translate(
        text=payload.text,
        source_language=payload.source_language,
        target_language=payload.target_language,
    )
    return TranslationResponse(**result)


@router.post("/process", response_model=VoiceProcessResponse)
async def process_voice(
    audio: UploadFile = File(...),
    source_language: str = Form(default="auto"),
    target_language: str = Form(default="en"),
    settings: Settings = Depends(get_settings),
) -> VoiceProcessResponse:
    audio_service = AudioService(settings)
    speech_service = SpeechService(settings)
    translation_service = TranslationService(settings)

    audio_bytes, filename = await audio_service.validate_and_read(audio)
    logger.info(
        "Processing voice '%s' (%d bytes, %s -> %s)",
        filename,
        len(audio_bytes),
        source_language,
        target_language,
    )

    transcription = await speech_service.transcribe(
        audio_bytes,
        filename,
        language=source_language,
    )
    translation = await translation_service.translate(
        text=transcription["transcript"],
        source_language=transcription["language"],
        target_language=target_language,
    )

    return VoiceProcessResponse(
        transcript=transcription["transcript"],
        translated_text=translation["translated_text"],
        source_language=translation["source_language"],
        target_language=translation["target_language"],
        duration_seconds=transcription["duration_seconds"],
        provider=translation["provider"],
    )
