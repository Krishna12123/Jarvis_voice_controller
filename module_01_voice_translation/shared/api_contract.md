# API Contract — Module 01: Voice Translation

Base URL (local development): `http://localhost:8000/api/v1`

Pipeline: **Microphone → Audio upload → Hindi speech-to-text → English translation → SQLite storage → AI command understanding**

## 1. Health Check

`GET /voice/health`

**Response `200 OK`**
```json
{
  "status": "ok",
  "service": "module_01_voice_translation",
  "stt_provider": "mock",
  "translation_provider": "mock"
}
```

## 2. Translate Voice (Upload → Hindi STT → English → SQLite → Command Preview)

`POST /voice/translate`

**Content-Type:** `multipart/form-data`
- `audio` (file, required): Recorded audio file (`.webm`, `.wav`, `.mp3`, `.m4a`, `.ogg`, `.flac`).

**Response `200 OK`**
```json
{
  "status": "success",
  "translation_id": 1,
  "original_text": "भावना को फोन लगाओ",
  "translated_text": "Call Bhavna.",
  "source_language": "hi",
  "target_language": "en",
  "command": {
    "intent": "make_call",
    "entities": {
      "contact_name": "Bhavna"
    },
    "status": "ready",
    "question": null
  }
}
```

## 3. Parse English Command (Optional Preview Endpoint)

`POST /voice/parse-command`

**Content-Type:** `application/json`
```json
{
  "text": "Call her"
}
```

**Response `200 OK`**
```json
{
  "intent": "make_call",
  "entities": {},
  "status": "needs_clarification",
  "question": "Who would you like me to call?"
}
```

## 4. List Translation History (Paginated)

`GET /translations?limit=20&offset=0`

**Response `200 OK`**
```json
{
  "items": [
    {
      "id": 1,
      "original_text": "भावना को फोन लगाओ",
      "translated_text": "Call Bhavna.",
      "source_language": "hi",
      "target_language": "en",
      "status": "translated",
      "created_at": "2026-12-25T09:00:00Z"
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```

## 5. Get Single Translation

`GET /translations/{id}`

Returns one `TranslationHistoryItem`, or `404 Not Found`.

## 6. Delete Translation

`DELETE /translations/{id}`

**Response `200 OK`**
```json
{
  "status": "deleted",
  "id": 1
}
```

## Error Format

Standard FastAPI JSON error payload:
```json
{
  "detail": "Uploaded audio file is empty."
}
```
