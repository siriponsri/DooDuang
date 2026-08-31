import json
import re
from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field, field_validator

from app.config import settings
from app.models.birth_profile import BirthProfile
from app.services import llm_client
from app.services.guardrail import GuardrailDecision, evaluate
from app.services.llm_client import LLMProviderError
from app.services.profile_parser import ProfileExtraction, extract_profile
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


def _history(request: ChatRequest) -> list[dict[str, str]]:
    return [item.model_dump() for item in request.history]


def _sse(payload: dict[str, object]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False, separators=(',', ':'))}\n\n"


def _profile_payload(extraction: ProfileExtraction) -> dict[str, object] | None:
    if not extraction.profile:
        return None
    payload = extraction.profile.model_dump(mode="json")
    if payload.get("birth_time"):
        payload["birth_time"] = str(payload["birth_time"])[:5]
    return payload


def _profile_event(extraction: ProfileExtraction) -> dict[str, object]:
    return {
        "type": "profile",
        "status": extraction.status,
        "profile": _profile_payload(extraction),
        "detected_fields": list(extraction.detected_fields),
        "missing_fields": list(extraction.missing_fields),
        "ambiguous_fields": list(extraction.ambiguous_fields),
    }


def _guardrail_payload(decision, extraction: ProfileExtraction) -> dict[str, object]:
    payload = decision.model_dump()
    if extraction.status != "none":
        payload["profile_capture"] = {
            "status": extraction.status,
            "detected_fields": list(extraction.detected_fields),
            "missing_fields": list(extraction.missing_fields),
            "ambiguous_fields": list(extraction.ambiguous_fields),
        }
    return payload


def _contains_thai(message: str) -> bool:
    return bool(re.search(r"[\u0E00-\u0E7F]", message))


def _profile_clarification(extraction: ProfileExtraction, message: str):
    thai = _contains_thai(message)
    profile_problems = set(extraction.missing_fields) | set(extraction.ambiguous_fields)
    date_problem = "birth_date" in profile_problems
    time_problem = "birth_time" in extraction.ambiguous_fields
    if thai:
        if date_problem and time_problem:
            detail = "กรุณาระบุวัน เดือน และปีเกิดให้ครบ เช่น 23 ธันวาคม 2548 และเขียนเวลาเป็นชั่วโมงกับนาที เช่น 08:37"
        elif date_problem:
            detail = "กรุณาระบุวัน เดือน และปีเกิดให้ครบ เช่น 23 ธันวาคม 2548 ผมจะไม่เดาวันที่ที่ไม่ครบ"
        else:
            detail = "เวลาเกิดยังไม่ชัดเจน กรุณาเขียนเป็นชั่วโมงกับนาที เช่น 08:37 หรือบอกว่าไม่ทราบเวลา"
        detail += " สถานที่เกิดเป็นข้อมูลเสริม กด Birth details ด้านบนเพื่อกรอกหรือแก้ไขได้"
    elif date_problem and time_problem:
        detail = "I need the complete day, month, and year, plus a clear time such as 08:37. I will not guess an incomplete date or time. Birthplace is optional; use Birth details above to enter or correct it."
    elif date_problem:
        detail = "I need the complete day, month, and year, for example 23 December 2005. I will not guess an incomplete date. Birth time and birthplace are optional; use Birth details above to enter or correct them."
    else:
        detail = "Your birth time is unclear. Write the hour and minute, for example 08:37, or say that you do not know the time. Birth details above can also be used to correct it."
    return GuardrailDecision(
        route="profile_clarification",
        allow_llm=False,
        reason="birth_details_incomplete_or_ambiguous",
        message=detail,
    )


def _profile_capture(message: str):
    if _contains_thai(message):
        confirmation = "รับข้อมูลวันเกิดแล้ว ผมจะใช้ข้อมูลนี้คำนวณคำถามถัดไปทันที และไม่เดาข้อมูลที่ไม่ได้ระบุ"
    else:
        confirmation = "I saved these birth details for this browser and can use them for the next question. I will not fill in anything you did not provide."
    return GuardrailDecision(
        route="profile_capture",
        allow_llm=False,
        reason="birth_details_captured_from_message",
        message=confirmation,
    )


def _effective_profile(request: ChatRequest, extraction: ProfileExtraction):
    return extraction.profile or request.profile


def _prepare_request(request: ChatRequest) -> tuple[GuardrailDecision, ProfileExtraction, dict[str, object], dict[str, object]]:
    extraction = extract_profile(request.message, request.profile)
    decision = evaluate(request.message)
    if decision.allow_llm and extraction.profile_signal and extraction.profile_only:
        if extraction.status == "complete":
            decision = _profile_capture(request.message)
        elif extraction.status in {"incomplete", "ambiguous"}:
            decision = _profile_clarification(extraction, request.message)
    profile = _effective_profile(request, extraction)
    reading = compute_reading(profile) if profile else general_reading()
    return decision, extraction, reading, _guardrail_payload(decision, extraction)


@router.post("/chat")
async def post_chat(request: ChatRequest):
    decision, extraction, reading, guardrail = _prepare_request(request)
    if not decision.allow_llm:
        return {
            "answer_markdown": decision.message,
            "reading": reading,
            "guardrail": guardrail,
            "profile": _profile_payload(extraction),
        }
    messages = build_messages(_history(request), request.message, reading, guardrail, _effective_profile(request, extraction))
    try:
        answer = await llm_client.complete(messages)
        if not isinstance(answer, str):
            answer = str(answer)
    except LLMProviderError as exc:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": True, "code": exc.code, "message": exc.message, "reading": reading},
        )
    return {"answer_markdown": answer, "reading": reading, "guardrail": guardrail, "profile": _profile_payload(extraction)}


@router.post("/chat/stream")
async def post_chat_stream(request: ChatRequest):
    decision, extraction, reading, guardrail = _prepare_request(request)
    if not decision.allow_llm:
        async def guided_events():
            yield _sse({"type": "guardrail", "guardrail": guardrail})
            yield _sse(_profile_event(extraction))
            yield _sse({"type": "reading", "reading": reading})
            yield _sse({"type": "delta", "content": decision.message or ""})
            yield _sse({"type": "done"})

        return StreamingResponse(
            guided_events(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )
    messages = build_messages(_history(request), request.message, reading, guardrail, _effective_profile(request, extraction))

    async def events():
        yield _sse({"type": "guardrail", "guardrail": guardrail})
        yield _sse(_profile_event(extraction))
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
