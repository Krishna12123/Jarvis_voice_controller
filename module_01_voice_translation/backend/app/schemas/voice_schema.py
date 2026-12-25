from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.command_schema import StructuredCommand


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "module_01_voice_translation"
    stt_provider: str
    translation_provider: str


class TextTranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class VoiceTranslateResponse(BaseModel):
    status: str = "success"
    translation_id: int
    original_text: str
    translated_text: str
    source_language: str = "hi"
    target_language: str = "en"
    command: StructuredCommand


class TranslationHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    original_text: str
    translated_text: str
    source_language: str
    target_language: str
    status: str
    created_at: datetime


class TranslationHistoryListResponse(BaseModel):
    items: list[TranslationHistoryItem]
    total: int = Field(ge=0)
    limit: int = Field(ge=1)
    offset: int = Field(ge=0)


class DeleteTranslationResponse(BaseModel):
    status: str = "deleted"
    id: int


class PermissionEventRequest(BaseModel):
    source: str = Field(..., min_length=1, max_length=64)
    permission: str = Field(..., min_length=1, max_length=64)
    status: str = Field(..., min_length=1, max_length=32)
    detail: str = Field(..., min_length=1, max_length=500)
    platform: str = Field(default="unknown", max_length=64)


class PermissionEventResponse(BaseModel):
    logged: bool = True
    status: str
