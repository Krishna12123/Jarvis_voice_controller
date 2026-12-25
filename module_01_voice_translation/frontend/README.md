# JARVIS Frontend

Standalone React + TypeScript + Framer Motion dashboard for the **JARVIS Personal AI Assistant**, intentionally separated from the Python backend (`Jarvis_voice_controller`).

## Modules
1. **Home** — Central animated microphone, real-time Web Audio API symmetric waveform, Hindi → English translation display, AI processing indicator, and quick command input bar.
2. **Tasks** — Main and Background task lanes with progress bars, device routing (`laptop`, `phone`, `cloud`), and manual queueing.
3. **Devices** — Laptop and Android connection status, battery, latency, capabilities, and per-device permissions.
4. **Memory** — Saved voice translation history (connected to Module 01 SQLite API), long-term memory facts, events, and JSON export.
5. **Settings** — Microphone language (`en-IN` / `hi-IN`), wake word toggle, AI engine selector, permissions, and FastAPI / WebSocket URLs.
6. **About** — Architecture pipeline overview.

## Quick Start

```bash
cd jarvis-frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

- **With Python backend running** (`http://localhost:8000`): connects automatically to `/api/v1/voice/health`, `/api/v1/voice/translate-text`, and `/api/v1/translations`, plus WebSocket at `ws://localhost:8000/api/v1/ws` when available.
- **Without backend running**: works seamlessly in **Local Preview / Standalone Mode** so you can test the animated microphone, real-time waveform, task lanes, devices, and UI flows immediately.
