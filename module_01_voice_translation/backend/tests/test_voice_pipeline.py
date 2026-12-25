import os
import sys
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database.connection import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.command_parser.command_parser import parse_command  # noqa: E402
from app.services.translation.translator import detect_language  # noqa: E402


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_jarvis_voice.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_health_endpoint(client: TestClient):
    res = client.get("/api/v1/voice/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "module_01_voice_translation"


def test_voice_translate_persists_and_cleans_temp_file(client: TestClient):
    temp_dir = Path(tempfile.gettempdir())
    before = set(temp_dir.glob("jarvis_audio_*"))

    res = client.post(
        "/api/v1/voice/translate",
        files={"audio": ("voice.webm", b"fake-audio-bytes", "audio/webm")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "success"
    assert body["translation_id"] >= 1
    assert body["original_text"] == "भावना को फोन लगाओ"
    assert body["translated_text"] == "Call Bhavna."
    assert body["source_language"] == "hi"
    assert body["target_language"] == "en"
    assert body["command"]["intent"] == "make_call"
    assert body["command"]["entities"]["contact_name"] == "Bhavna"
    assert body["command"]["status"] == "ready"

    after = set(temp_dir.glob("jarvis_audio_*"))
    assert after == before

    # Verify saved in SQLite history
    hist = client.get("/api/v1/translations?limit=10&offset=0")
    assert hist.status_code == 200
    hist_body = hist.json()
    assert hist_body["total"] == 1
    assert hist_body["items"][0]["id"] == body["translation_id"]
    assert hist_body["items"][0]["original_text"] == "भावना को फोन लगाओ"
    assert hist_body["items"][0]["translated_text"] == "Call Bhavna."


def test_empty_audio_rejected_and_not_saved(client: TestClient):
    res = client.post(
        "/api/v1/voice/translate",
        files={"audio": ("empty.webm", b"", "audio/webm")},
    )
    assert res.status_code == 400
    hist = client.get("/api/v1/translations")
    assert hist.json()["total"] == 0


def test_unsupported_audio_format_rejected(client: TestClient):
    res = client.post(
        "/api/v1/voice/translate",
        files={"audio": ("notes.txt", b"hello", "text/plain")},
    )
    assert res.status_code == 400


def test_history_get_and_delete_lifecycle(client: TestClient):
    create_res = client.post(
        "/api/v1/voice/translate",
        files={"audio": ("voice.webm", b"audio-data", "audio/webm")},
    )
    translation_id = create_res.json()["translation_id"]

    get_res = client.get(f"/api/v1/translations/{translation_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == translation_id

    del_res = client.delete(f"/api/v1/translations/{translation_id}")
    assert del_res.status_code == 200
    assert del_res.json() == {"status": "deleted", "id": translation_id}

    missing_res = client.get(f"/api/v1/translations/{translation_id}")
    assert missing_res.status_code == 404


def test_command_parser_clear_and_ambiguous():
    clear = parse_command("Call Bhavna.")
    assert clear.intent == "make_call"
    assert clear.entities == {"contact_name": "Bhavna"}
    assert clear.status == "ready"
    assert clear.question is None

    ambiguous = parse_command("Call her")
    assert ambiguous.intent == "make_call"
    assert ambiguous.entities == {}
    assert ambiguous.status == "needs_clarification"
    assert ambiguous.question == "Who would you like me to call?"


def test_parse_command_endpoint(client: TestClient):
    res = client.post("/api/v1/voice/parse-command", json={"text": "Call her"})
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "needs_clarification"
    assert body["question"] == "Who would you like me to call?"


def test_detect_language_english_hindi_hinglish():
    assert detect_language("What's the weather today?") == "en"
    assert detect_language("Call Bhavna") == "en"
    assert detect_language("aaj ka weather kya hai") == "hi"
    assert detect_language("haa bhai") == "hi"
    assert detect_language("भावना को फोन लगाओ") == "hi"


def test_english_text_not_translated_passthrough(client: TestClient):
    res = client.post(
        "/api/v1/voice/translate-text",
        json={"text": "What's the weather today?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["source_language"] == "en"
    assert body["target_language"] == "en"
    assert body["original_text"] == "What's the weather today?"
    assert body["translated_text"] == "What's the weather today?"


def test_permission_event_logging_endpoint(client: TestClient, caplog):
    with caplog.at_level("WARNING"):
        res = client.post(
            "/api/v1/voice/permission-event",
            json={
                "source": "jarvis-frontend",
                "permission": "system_mic",
                "status": "denied",
                "detail": "Permission denied by system",
                "platform": "windows",
            },
        )
    assert res.status_code == 200
    assert res.json() == {"logged": True, "status": "denied"}
    assert "Permission denied by system" in caplog.text

