import json
import logging
from collections.abc import AsyncGenerator
from typing import Any

import httpx

from app.config import settings


logger = logging.getLogger(__name__)
TIMEOUT = httpx.Timeout(connect=7.0, write=15.0, read=120.0, pool=7.0)


class LLMProviderError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 502):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def _ensure_configured() -> None:
    if not settings.LLM_API_KEY.strip():
        raise LLMProviderError(
            "llm_not_configured",
            "OpenRouter is not configured. Computed chart evidence remains available, but interpretation needs a server-side API key.",
            503,
        )


def _headers() -> dict[str, str]:
    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY}",
        "Content-Type": "application/json",
    }
    if settings.LLM_HTTP_REFERER:
        headers["HTTP-Referer"] = settings.LLM_HTTP_REFERER
    if settings.LLM_APP_TITLE:
        headers["X-Title"] = settings.LLM_APP_TITLE
    return headers


def map_status(status: int) -> LLMProviderError:
    if status == 400:
        return LLMProviderError("provider_bad_request", "The model could not accept this request. Try a shorter question.", 502)
    if status == 401:
        return LLMProviderError("provider_unauthorized", "The OpenRouter API key was rejected. Check LLM_API_KEY on the server.", 502)
    if status == 404:
        return LLMProviderError("model_not_found", "The configured model was not found. Check LLM_MODEL.", 502)
    if status == 429:
        return LLMProviderError("provider_rate_limited", "The free model is busy. Try again in a moment.", 503)
    if status >= 500:
        return LLMProviderError("provider_unavailable", "The model provider is temporarily unavailable.", 503)
    return LLMProviderError("provider_error", f"The model provider returned an unexpected response ({status}).", 502)


def _payload(messages: list[dict[str, str]], stream: bool) -> dict[str, Any]:
    return {"model": settings.LLM_MODEL, "messages": messages, "stream": stream, "temperature": 0.35}


async def complete(messages: list[dict[str, str]]) -> str:
    _ensure_configured()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            response = await client.post(
                f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions",
                headers=_headers(),
                json=_payload(messages, stream=False),
            )
            if response.status_code >= 400:
                raise map_status(response.status_code)
            try:
                content = response.json()["choices"][0]["message"]["content"]
            except (ValueError, KeyError, IndexError, TypeError) as exc:
                raise LLMProviderError("malformed_provider_response", "The model returned an unreadable response.", 502) from exc
            if not isinstance(content, str) or not content.strip():
                raise LLMProviderError("empty_provider_response", "The model returned an empty response.", 502)
            return content
    except LLMProviderError:
        raise
    except httpx.TimeoutException as exc:
        raise LLMProviderError("provider_timeout", "The model took too long to respond. Try again.", 504) from exc
    except httpx.ConnectError as exc:
        raise LLMProviderError("provider_connection", "DooDuang could not reach the model provider.", 502) from exc
    except httpx.HTTPError as exc:
        raise LLMProviderError("provider_connection", "The connection to the model provider was interrupted.", 502) from exc


async def stream(messages: list[dict[str, str]]) -> AsyncGenerator[str, None]:
    _ensure_configured()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async with client.stream(
                "POST",
                f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions",
                headers=_headers(),
                json=_payload(messages, stream=True),
            ) as response:
                if response.status_code >= 400:
                    await response.aread()
                    raise map_status(response.status_code)
                async for line in response.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    raw = line[5:].strip()
                    if not raw:
                        continue
                    if raw == "[DONE]":
                        return
                    try:
                        event = json.loads(raw)
                        content = event.get("choices", [{}])[0].get("delta", {}).get("content")
                    except (ValueError, IndexError, TypeError, AttributeError):
                        logger.warning("ignored malformed provider stream event")
                        continue
                    if isinstance(content, str) and content:
                        yield content
    except LLMProviderError:
        raise
    except httpx.TimeoutException as exc:
        raise LLMProviderError("provider_timeout", "The model took too long to respond. Try again.", 504) from exc
    except httpx.ConnectError as exc:
        raise LLMProviderError("provider_connection", "DooDuang could not reach the model provider.", 502) from exc
    except httpx.HTTPError as exc:
        raise LLMProviderError("provider_connection", "The connection to the model provider was interrupted.", 502) from exc


async def list_models() -> list[dict[str, Any]]:
    _ensure_configured()
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        response = await client.get(f"{settings.LLM_BASE_URL.rstrip('/')}/models", headers=_headers())
        if response.status_code >= 400:
            raise map_status(response.status_code)
        try:
            models = response.json().get("data", [])
        except (ValueError, AttributeError) as exc:
            raise LLMProviderError("malformed_provider_response", "The provider returned an unreadable model list.", 502) from exc
        return models if isinstance(models, list) else []
