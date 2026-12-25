from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import Settings, get_settings
from app.database.connection import get_db
from app.database.repository import (
    delete_translation,
    get_translation,
    list_translations,
    save_translation,
)
from app.schemas.command_schema import CommandParseRequest, StructuredCommand
from app.schemas.voice_schema import (
    DeleteTranslationResponse,
    HealthResponse,
    PermissionEventRequest,
    PermissionEventResponse,
    TextTranslateRequest,
    TranslationHistoryItem,
    TranslationHistoryListResponse,
    VoiceTranslateResponse,
)
from app.services.audio_service import AudioService, process_voice
from app.services.command_parser.command_parser import parse_command
from app.services.translation.translator import detect_and_translate
from app.utils.logger import get_logger

router = APIRouter(prefix="/api/v1", tags=["Voice Translation"])
logger = get_logger(__name__)


@router.get("/voice/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="module_01_voice_translation",
        stt_provider=settings.stt_provider,
        translation_provider=settings.translation_provider,
    )


@router.post("/voice/translate", response_model=VoiceTranslateResponse)
async def translate_voice(
    audio: UploadFile = File(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> VoiceTranslateResponse:
    audio_service = AudioService(settings)
    temp_path: str | None = None
    try:
        temp_path = await audio_service.validate_and_save_temp(audio)
        logger.info("Processing uploaded audio clip.")
        result = process_voice(audio_path=temp_path, db=db)
        return VoiceTranslateResponse(**result)
    finally:
        audio_service.cleanup_temp(temp_path)


@router.post("/voice/translate-text", response_model=VoiceTranslateResponse)
def translate_spoken_text(
    payload: TextTranslateRequest,
    db: Session = Depends(get_db),
) -> VoiceTranslateResponse:
    spoken_text = payload.text.strip()
    if not spoken_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spoken transcript is empty.",
        )

    try:
        english_text, source_language, record_status = detect_and_translate(spoken_text)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Translation failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Translation service failed. Check internet connection or provider config.",
        ) from exc

    try:
        record = save_translation(
            db=db,
            original_text=spoken_text,
            translated_text=english_text,
            source_language=source_language,
            target_language="en",
            status=record_status,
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

    return VoiceTranslateResponse(
        status="success",
        translation_id=record.id,
        original_text=record.original_text,
        translated_text=record.translated_text,
        source_language=record.source_language,
        target_language=record.target_language,
        command=command,
    )


@router.post("/voice/parse-command", response_model=StructuredCommand)
def parse_english_command(payload: CommandParseRequest) -> StructuredCommand:
    return parse_command(payload.text)


@router.post("/voice/permission-event", response_model=PermissionEventResponse)
def log_permission_event(payload: PermissionEventRequest) -> PermissionEventResponse:
    """Log client-side OS/browser/device permission failures for diagnostics."""
    log_level = logger.warning if payload.status.lower() != "granted" else logger.info
    log_level(
        "Permission event | source=%s permission=%s status=%s platform=%s detail=%s",
        payload.source,
        payload.permission,
        payload.status,
        payload.platform,
        payload.detail,
    )
    return PermissionEventResponse(logged=True, status=payload.status)


@router.get("/translations", response_model=TranslationHistoryListResponse)
def get_translation_history(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> TranslationHistoryListResponse:
    try:
        records, total = list_translations(db=db, limit=limit, offset=offset)
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch translation history: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve translation history.",
        ) from exc

    return TranslationHistoryListResponse(
        items=[TranslationHistoryItem.model_validate(r) for r in records],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/translations/{translation_id}", response_model=TranslationHistoryItem)
def get_translation_by_id(
    translation_id: int,
    db: Session = Depends(get_db),
) -> TranslationHistoryItem:
    try:
        record = get_translation(db=db, translation_id=translation_id)
    except SQLAlchemyError as exc:
        logger.error("Failed to fetch translation %d: %s", translation_id, type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve translation record.",
        ) from exc

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Translation {translation_id} not found.",
        )
    return TranslationHistoryItem.model_validate(record)


@router.delete("/translations/{translation_id}", response_model=DeleteTranslationResponse)
def delete_translation_by_id(
    translation_id: int,
    db: Session = Depends(get_db),
) -> DeleteTranslationResponse:
    try:
        deleted = delete_translation(db=db, translation_id=translation_id)
    except SQLAlchemyError as exc:
        logger.error("Failed to delete translation %d: %s", translation_id, type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete translation record.",
        ) from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Translation {translation_id} not found.",
        )
    return DeleteTranslationResponse(status="deleted", id=translation_id)
