from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "module_01_voice_translation"
    stt_provider: str
    translation_provider: str


class TranscriptionResponse(BaseModel):
    transcript: str
    language: str
    duration_seconds: float = Field(ge=0.0)
    provider: str


class TranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    source_language: str = Field(default="auto", min_length=2, max_length=10)
    target_language: str = Field(..., min_length=2, max_length=10)


class TranslationResponse(BaseModel):
    original_text: str
    translated_text: str
    source_language: str
    target_language: str
    provider: str


class VoiceProcessResponse(BaseModel):
    transcript: str
    translated_text: str
    source_language: str
    target_language: str
    duration_seconds: float = Field(ge=0.0)
    provider: str
