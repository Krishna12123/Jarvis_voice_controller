import httpx

from app.config import Settings
from app.utils.logger import get_logger

logger = get_logger(__name__)


class TranslationService:
    """Text translation service with pluggable provider support."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.provider = settings.translation_provider.lower().strip()

    async def translate(
        self,
        text: str,
        target_language: str,
        source_language: str = "auto",
    ) -> dict:
        if source_language != "auto" and source_language == target_language:
            return {
                "original_text": text,
                "translated_text": text,
                "source_language": source_language,
                "target_language": target_language,
                "provider": "passthrough",
            }

        if self.provider == "google" and self.settings.google_translate_api_key:
            return await self._translate_google(text, target_language, source_language)

        if self.provider != "mock":
            logger.warning(
                "Translation provider '%s' is not configured; falling back to mock translation.",
                self.provider,
            )

        return {
            "original_text": text,
            "translated_text": f"[{target_language}] {text}",
            "source_language": source_language,
            "target_language": target_language,
            "provider": "mock",
        }

    async def _translate_google(
        self,
        text: str,
        target_language: str,
        source_language: str,
    ) -> dict:
        params: dict[str, str] = {
            "q": text,
            "target": target_language,
            "key": self.settings.google_translate_api_key,
        }
        if source_language and source_language != "auto":
            params["source"] = source_language

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://translation.googleapis.com/language/translate/v2",
                params=params,
            )
            response.raise_for_status()
            payload = response.json()

        translation = payload["data"]["translations"][0]
        return {
            "original_text": text,
            "translated_text": translation.get("translatedText", ""),
            "source_language": translation.get("detectedSourceLanguage", source_language),
            "target_language": target_language,
            "provider": "google",
        }
