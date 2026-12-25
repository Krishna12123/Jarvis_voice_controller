from typing import Any, Literal

from pydantic import BaseModel, Field


class CommandParseRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class StructuredCommand(BaseModel):
    intent: str
    entities: dict[str, Any] = Field(default_factory=dict)
    status: Literal["ready", "needs_clarification", "unknown"] = "unknown"
    question: str | None = None
