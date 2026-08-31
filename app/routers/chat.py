import json
from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator

from app.config import settings
from app.models.birth_profile import BirthProfile
from app.services import llm_client
from app.services.guardrail import evaluate
from app.services.llm_client import LLMProviderError
from app.services.prompt_builder import build_messages
from app.services.reading_service import compute_reading, general_reading


router = APIRouter(prefix="/api/v1", tags=["chat"])


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=settings.MAX_MESSAGE_CHARS)
    history: list[HistoryMessage] = Field(default_factory=list, max_length=settings.MAX_HISTORY_MESSAGES)
    profile: BirthProfile | None = None

    @field_validator("message")
    @classmethod
    def reject_blank_message(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Please enter a question")
        return trimmed


class GuardrailRequest(BaseModel):
    message: str = Field(min_length=1, max_length=settings.MAX_MESSAGE_CHARS)


def _reading_for(request: ChatRequest) -> dict[str, object]:
    return compute_reading(request.profile) if request.profile else general_reading()


def _history(request: ChatRequest) -> list[dict[str, str]]:
    return [item.model_dump() for item in request.history]


def _sse(payload: dict[str, object]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False, separators=(',', ':'))}\n\n"


@router.post("/chat")
async def post_chat(request: ChatRequest):
    decision = evaluate(request.message)
    if not decision.allow_llm:
        return {
            "answer_markdown": decision.message,
            "reading": general_reading(),
            "guardrail": decision.model_dump(),
        }
    reading = _reading_for(request)
    messages = build_messages(_history(request), request.message, reading, decision.model_dump())
    try:
        answer = await llm_client.complete(messages)
    except LLMProviderError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": True, "code": exc.code, "message": exc.message, "reading": reading},
        )
    return {"answer_markdown": answer, "reading": reading, "guardrail": decision.model_dump()}


@router.post("/chat/stream")
async def post_chat_stream(request: ChatRequest):
    decision = evaluate(request.message)
    if not decision.allow_llm:
        async def guided_events():
            yield _sse({"type": "guardrail", "guardrail": decision.model_dump()})
            yield _sse({"type": "reading", "reading": general_reading()})
            yield _sse({"type": "delta", "content": decision.message})
            yield _sse({"type": "done"})

        return StreamingResponse(
            guided_events(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )
    reading = _reading_for(request)
    messages = build_messages(_history(request), request.message, reading, decision.model_dump())

    async def events():
        yield _sse({"type": "guardrail", "guardrail": decision.model_dump()})
        yield _sse({"type": "reading", "reading": reading})
        try:
            async for content in llm_client.stream(messages):
                yield _sse({"type": "delta", "content": content})
        except LLMProviderError as exc:
            yield _sse({"type": "error", "code": exc.code, "message": exc.message})
        yield _sse({"type": "done"})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )


@router.post("/guardrail/evaluate")
async def evaluate_guardrail(request: GuardrailRequest):
    """Expose the deterministic route for tests and transparent client diagnostics."""

    return evaluate(request.message).model_dump()


@router.post("/chat/reset")
async def reset_chat():
    """Compatibility endpoint; P0 conversation state lives in the browser."""
    return {"ok": True, "storage": "client"}


@router.get("/models")
async def get_models():
    try:
        return {"models": await llm_client.list_models()}
    except LLMProviderError as exc:
        return JSONResponse(status_code=exc.status_code, content={"error": True, "code": exc.code, "message": exc.message})
