import json
import re
from abc import ABC, abstractmethod


class LLMError(Exception):
    """Raised when a model call fails or returns unusable output."""


class LLMProvider(ABC):
    """Every model provider implements this one method, so the rest of the app
    never needs to know which provider is in use."""

    @abstractmethod
    async def complete(self, system: str, user: str, max_tokens: int) -> str: ...

    async def complete_json(self, system: str, user: str, max_tokens: int = 2000) -> dict:
        text = await self.complete(system, user, max_tokens)
        return parse_json(text)


def parse_json(text: str) -> dict:
    """Pull a JSON object out of a model reply, even if it is wrapped in code fences."""
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        start, end = cleaned.find("{"), cleaned.rfind("}")
        if start == -1 or end <= start:
            raise LLMError("The model did not return JSON. Try again or pick another model.")
        try:
            data = json.loads(cleaned[start : end + 1])
        except json.JSONDecodeError as exc:
            raise LLMError("The model returned malformed JSON. Try again.") from exc
    if not isinstance(data, dict):
        raise LLMError("The model returned an unexpected format.")
    return data
