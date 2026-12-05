import anthropic
import openai

from .base import LLMError, LLMProvider
from .demo import DemoProvider

GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
GROQ_BASE_URL = "https://api.groq.com/openai/v1"


class OpenAICompatibleProvider(LLMProvider):
    """OpenAI, Gemini, Groq and Ollama all accept the OpenAI chat format."""

    def __init__(self, model: str, api_key: str, base_url: str | None = None,
                 token_param: str = "max_tokens", json_mode: bool = True):
        self.model = model
        self.client = openai.AsyncOpenAI(api_key=api_key, base_url=base_url, timeout=120)
        self.token_param = token_param
        self.json_mode = json_mode

    async def complete(self, system: str, user: str, max_tokens: int) -> str:
        kwargs = {
            "model": self.model,
            "messages": [{"role": "system", "content": system},
                         {"role": "user", "content": user}],
            self.token_param: max_tokens,
        }
        if self.json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        try:
            response = await self.client.chat.completions.create(**kwargs)
        except openai.AuthenticationError as exc:
            raise LLMError("The API key for this model was rejected. Check your .env file.") from exc
        except openai.RateLimitError as exc:
            raise LLMError("Rate limit or credit limit reached for this model.") from exc
        except openai.NotFoundError as exc:
            raise LLMError(f"Model '{self.model}' was not found. Update backend/app/llm/models.json.") from exc
        except openai.APIConnectionError as exc:
            raise LLMError("Could not reach the model provider. Check your internet or Ollama.") from exc
        except openai.APIError as exc:
            raise LLMError(f"Model provider error: {exc}") from exc
        content = response.choices[0].message.content if response.choices else None
        if not content:
            raise LLMError("The model returned an empty reply. Try again.")
        return content


class AnthropicProvider(LLMProvider):
    def __init__(self, model: str, api_key: str):
        self.model = model
        self.client = anthropic.AsyncAnthropic(api_key=api_key, timeout=120)

    async def complete(self, system: str, user: str, max_tokens: int) -> str:
        try:
            response = await self.client.messages.create(
                model=self.model,
                # Thinking tokens count toward max_tokens, so leave room for them.
                max_tokens=max_tokens + 4000,
                system=system,
                messages=[{"role": "user", "content": user}],
                output_config={"effort": "low"},
            )
        except anthropic.AuthenticationError as exc:
            raise LLMError("The Anthropic API key was rejected. Check your .env file.") from exc
        except anthropic.RateLimitError as exc:
            raise LLMError("Rate limit or credit limit reached for this model.") from exc
        except anthropic.NotFoundError as exc:
            raise LLMError(f"Model '{self.model}' was not found. Update backend/app/llm/models.json.") from exc
        except anthropic.APIConnectionError as exc:
            raise LLMError("Could not reach Anthropic. Check your internet connection.") from exc
        except anthropic.APIStatusError as exc:
            raise LLMError(f"Anthropic error: {exc.message}") from exc
        if response.stop_reason == "refusal":
            raise LLMError("The model declined this request. Try rephrasing or another model.")
        text = "".join(block.text for block in response.content if block.type == "text")
        if not text:
            raise LLMError("The model returned an empty reply. Try again.")
        return text


def build_provider(provider: str, model: str, settings) -> LLMProvider:
    if provider == "demo":
        return DemoProvider()
    if provider == "openai":
        return OpenAICompatibleProvider(model, settings.openai_api_key,
                                        token_param="max_completion_tokens")
    if provider == "gemini":
        return OpenAICompatibleProvider(model, settings.gemini_api_key, GEMINI_BASE_URL)
    if provider == "groq":
        return OpenAICompatibleProvider(model, settings.groq_api_key, GROQ_BASE_URL)
    if provider == "ollama":
        return OpenAICompatibleProvider(model, "ollama", settings.ollama_base_url)
    if provider == "anthropic":
        return AnthropicProvider(model, settings.anthropic_api_key)
    raise LLMError(f"Unknown provider '{provider}'.")
