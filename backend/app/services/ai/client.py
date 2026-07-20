import logging
import time
from typing import Any

from openai import OpenAI

from app.core.config import Settings, get_settings

logger = logging.getLogger(__name__)


class OpenAIClientError(Exception):
    def __init__(self, message: str, retryable: bool = False) -> None:
        super().__init__(message)
        self.message = message
        self.retryable = retryable


class OpenAIClient:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self._client = OpenAI(
            api_key=self.settings.openai_api_key,
            timeout=self.settings.openai_timeout_seconds,
            max_retries=0,
        )

    def _call_with_retry(self, fn: Any) -> Any:
        last_error: Exception | None = None
        max_retries = self.settings.openai_max_retries

        for attempt in range(max_retries + 1):
            try:
                return fn()
            except Exception as exc:
                last_error = exc
                if attempt >= max_retries:
                    break
                delay = 2**attempt
                logger.warning(
                    "OpenAI call failed (attempt %s/%s) with error: %s. Retrying in %ss",
                    attempt + 1,
                    max_retries + 1,
                    exc,
                    delay,
                )
                time.sleep(delay)

        assert last_error is not None
        raise OpenAIClientError(
            message=f"OpenAI request failed: {last_error}",
            retryable=True,
        ) from last_error

    def ping(self) -> dict[str, str]:
        """Minimal Responses API call to verify connectivity."""

        def _call() -> Any:
            return self._client.responses.create(
                model=self.settings.openai_model,
                input="Reply with exactly: TeamForge AI is online.",
            )

        response = self._call_with_retry(_call)
        text = getattr(response, "output_text", None) or "connected"

        usage = getattr(response, "usage", None)
        if usage is not None:
            logger.info(
                "OpenAI ping tokens — input: %s, output: %s",
                getattr(usage, "input_tokens", "?"),
                getattr(usage, "output_tokens", "?"),
            )

        return {
            "model": self.settings.openai_model,
            "message": text.strip(),
        }


def get_openai_client() -> OpenAIClient:
    return OpenAIClient()
