import re

from app.schemas.command_schema import StructuredCommand

_AMBIGUOUS_PRONOUNS = {"her", "him", "them", "someone", "it", "that person"}

_CALL_PATTERN = re.compile(r"^(?:please\s+)?(?:call|dial|phone|ring)\s+(.+?)[.!?]*$", re.IGNORECASE)
_MESSAGE_PATTERN = re.compile(
    r"^(?:please\s+)?(?:send\s+(?:a\s+)?message\s+to|message|text)\s+(.+?)[.!?]*$",
    re.IGNORECASE,
)


def parse_command(english_text: str) -> StructuredCommand:
    """Convert translated English text into a validated structured command.

    Does NOT execute any actions. Designed so an LLM-backed parser can drop in later.
    """
    text = english_text.strip()
    if not text:
        return StructuredCommand(intent="unknown", entities={}, status="unknown")

    call_match = _CALL_PATTERN.match(text)
    if call_match:
        target = call_match.group(1).strip()
        if target.lower() in _AMBIGUOUS_PRONOUNS:
            return StructuredCommand(
                intent="make_call",
                entities={},
                status="needs_clarification",
                question="Who would you like me to call?",
            )
        return StructuredCommand(
            intent="make_call",
            entities={"contact_name": target},
            status="ready",
        )

    msg_match = _MESSAGE_PATTERN.match(text)
    if msg_match:
        target = msg_match.group(1).strip()
        if target.lower() in _AMBIGUOUS_PRONOUNS:
            return StructuredCommand(
                intent="send_message",
                entities={},
                status="needs_clarification",
                question="Who would you like me to message?",
            )
        return StructuredCommand(
            intent="send_message",
            entities={"contact_name": target},
            status="ready",
        )

    return StructuredCommand(
        intent="general_query",
        entities={"text": text},
        status="ready",
    )
