# JARVIS — Module 01: Voice Translation

Pipeline: **Microphone → Audio upload → Hindi speech-to-text → English translation → SQLite storage → AI command understanding**

> Module 01 produces reliable, stored English text and a structured command preview. Device execution belongs to a later, permission-controlled agent.

## Quick Start

### 1. Backend

```bash
cd module_01_voice_translation/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --reload-dir app --port 8000
```

API docs: `http://localhost:8000/docs`

Run tests:

```bash
pytest
```

### 2. Frontend

```bash
cd module_01_voice_translation/frontend
npm install
cp .env.example .env
npm run dev
```

Frontend: `http://localhost:5173`
