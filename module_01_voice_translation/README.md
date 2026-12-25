# JARVIS — Module 01: Voice Translation

Real-time voice capture, speech-to-text transcription, and language translation module for JARVIS.

## Structure

- `frontend/` — React + Vite interface with microphone recording, live waveform visualizer, listening status, and translation panel.
- `backend/` — FastAPI service handling audio validation, speech-to-text, and translation pipelines.
- `shared/api_contract.md` — Shared REST API contract between frontend and backend.

## Quick Start

### 1. Backend

```bash
cd module_01_voice_translation/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs`.

### 2. Frontend

```bash
cd module_01_voice_translation/frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8000`.
