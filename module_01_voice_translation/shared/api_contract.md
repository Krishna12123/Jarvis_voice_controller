# API Contract — Module 01: Voice Translation

Base URL (local development): `http://localhost:8000/api/v1/voice`

## 1. Health Check

`GET /health`

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "module_01_voice_translation",
  "stt_provider": "mock",
  "translation_provider": "mock"
}
```

## 2. Transcribe Audio

`POST /transcribe`

**Content-Type:** `multipart/form-data`
- `audio` (file, required): Recorded audio file (`.webm`, `.wav`, `.mp3`, `.m4a`, `.ogg`).
- `language` (string, optional): ISO 639-1 source language code (default: `"auto"`).

**Response `200 OK`**
```json
{
  "transcript": "Hello Jarvis, translate this sentence.",
  "language": "en",
  "duration_seconds": 2.4,
  "provider": "mock"
}
```

## 3. Translate Text

`POST /translate`

**Content-Type:** `application/json`
```json
{
  "text": "Hello Jarvis",
  "source_language": "auto",
  "target_language": "hi"
}
```

**Response `200 OK`**
```json
{
  "original_text": "Hello Jarvis",
  "translated_text": "[hi] Hello Jarvis",
  "source_language": "auto",
  "target_language": "hi",
  "provider": "mock"
}
```

## 4. End-to-End Voice Process (Transcribe + Translate)

`POST /process`

**Content-Type:** `multipart/form-data`
- `audio` (file, required): Recorded audio file.
- `source_language` (string, optional): ISO 639-1 code or `"auto"` (default: `"auto"`).
- `target_language` (string, optional): ISO 639-1 target language code (default: `"en"`).

**Response `200 OK`**
```json
{
  "transcript": "Hello Jarvis, translate this sentence.",
  "translated_text": "[hi] Hello Jarvis, translate this sentence.",
  "source_language": "en",
  "target_language": "hi",
  "duration_seconds": 2.4,
  "provider": "mock"
}
```

## Error Format

Standard FastAPI JSON error payload:
```json
{
  "detail": "Unsupported audio format."
}
```
