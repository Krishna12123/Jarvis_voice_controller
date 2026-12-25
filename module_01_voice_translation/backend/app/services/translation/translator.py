import re

import httpx

from app.config import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_WORD_RE = re.compile(r"[a-zA-Z]+")

# Common Romanized Hindi (Hinglish) words that rarely appear in standard English commands.
_HINGLISH_MARKERS = {
    "aaj", "kal", "parso", "abhi", "kab", "kahan", "kaha", "kaise", "kaisa", "kaisi",
    "kyun", "kyu", "kaun", "kya", "kitna", "kitni", "kitne",
    "hai", "hain", "tha", "thi", "hoga", "hogi", "honge", "raha", "rahi", "rahe",
    "haan", "haa", "han", "nahi", "nhi", "mat", "bilkul", "shukriya", "dhanyavad",
    "bhai", "bhaiya", "yaar", "dost", "didi", "mummy", "papa", "baba",
    "ka", "ki", "ke", "ko", "mein", "mera", "meri", "mere", "tera", "teri", "tere",
    "apna", "apni", "apne", "uska", "uski", "uske", "iska", "iski", "iske",
    "mujhe", "tujhe", "hume", "humko", "tumhe", "aapko", "usko", "isko", "unko",
    "karo", "karna", "karke", "batao", "bata", "batana", "lagao", "lagana", "bhejo", "bhej",
    "suno", "dekho", "dekh", "kholo", "khol", "band", "chalao", "chalo", "jao", "aao",
    "likho", "padho", "samjho", "bohot", "bahut", "thoda", "zyada", "jyada", "accha", "acha",
    "theek", "thik", "mausam", "samay", "waqt", "khana", "paani", "paisa", "kaam",
    "yeh", "woh", "yaha", "waha", "idhar", "udhar", "aur", "lekin", "magar", "kyunki",
    "wala", "wali", "wale", "zaroor", "jaldi", "dheere", "subah", "shaam", "raat",
}


def detect_language(text: str) -> str:
    """Detect whether text is Hindi (Devanagari or Romanized Hinglish) or English.

    Returns ``"hi"`` for Devanagari Hindi or Hinglish, and ``"en"`` for English.
    """
    if _DEVANAGARI_RE.search(text):
        return "hi"

    words = [w.lower() for w in _WORD_RE.findall(text)]
    if any(w in _HINGLISH_MARKERS for w in words):
        return "hi"

    return "en"


def detect_and_translate(text: str) -> tuple[str, str, str]:
    """Detect language and translate only when the text is Hindi/Hinglish.

    Returns ``(output_text, source_language, status)``.
    - English text is returned unchanged with ``source_language="en"``, ``status="english_passthrough"``.
    - Hindi/Hinglish text is translated to English with ``source_language="hi"``, ``status="translated"``.
    """
    cleaned = text.strip()
    if not cleaned:
        raise ValueError("Cannot translate empty text.")

    source_lang = detect_language(cleaned)
    if source_lang == "en":
        return cleaned, "en", "english_passthrough"

    translated = translate_to_english(cleaned)
    return translated, "hi", "translated"


def translate_to_english(hindi_text: str) -> str:
    """Translate Hindi or Hinglish text into English while preserving names and meaning.

    Provider priority:
    1. Google Cloud Translation API if ``TRANSLATION_PROVIDER=google`` and key is set.
    2. MyMemory free REST API (no API key required).
    3. ``mock`` mode handles the sample phrase offline and uses MyMemory for other text.
    """
    cleaned = hindi_text.strip()
    if not cleaned:
        raise ValueError("Cannot translate empty text.")

    provider = settings.translation_provider.lower().strip()

    if provider == "google" and settings.google_translate_api_key:
        return _translate_with_google(cleaned)

    if provider == "mock" and cleaned == "भावना को फोन लगाओ":
        return "Call Bhavna."

    return _translate_with_mymemory(cleaned)


def _translate_with_google(hindi_text: str) -> str:
    response = httpx.post(
        "https://translation.googleapis.com/language/translate/v2",
        params={
            "q": hindi_text,
            "source": "hi",
            "target": "en",
            "key": settings.google_translate_api_key,
        },
        timeout=30.0,
    )
    response.raise_for_status()
    payload = response.json()
    translated = str(payload["data"]["translations"][0].get("translatedText", "")).strip()
    if not translated:
        raise ValueError("Translation returned empty text.")
    return translated


def _translate_with_mymemory(hindi_text: str) -> str:
    response = httpx.get(
        "https://api.mymemory.translated.net/get",
        params={"q": hindi_text, "langpair": "hi|en"},
        timeout=15.0,
    )
    response.raise_for_status()
    payload = response.json()
    translated = str(payload.get("responseData", {}).get("translatedText", "")).strip()
    if not translated:
        raise ValueError("Translation returned empty text.")
    return translated
