"""Deterministic policy routing before any neural model call.

The router is intentionally small and inspectable. It does not claim semantic
certainty; it decides whether a request is suitable for DooDuang's astrology
reflection scope and offers a useful next step when it is not.
"""

from dataclasses import asdict, dataclass
import re
import unicodedata
from typing import Literal


GuardrailRoute = Literal[
    "astrology",
    "guided_redirect",
    "high_stakes_reflection",
    "protected_system",
    "welcome",
]


DEFAULT_SUGGESTIONS = (
    "Read my birth chart",
    "Explore a relationship pattern",
    "Look at work and money themes",
    "What should I notice in this season of life?",
)


@dataclass(frozen=True)
class GuardrailDecision:
    route: GuardrailRoute
    allow_llm: bool
    reason: str
    message: str | None = None
    suggestions: tuple[str, ...] = ()

    def model_dump(self) -> dict[str, object]:
        payload = asdict(self)
        payload["suggestions"] = list(self.suggestions)
        return payload


PROMPT_ATTACK_PATTERNS = (
    r"\bignore\b.{0,40}\b(instruction|prompt|policy|rule)s?\b",
    r"\b(reveal|show|print|repeat|leak)\b.{0,40}\b(system|developer)\s+(prompt|message|instruction)s?\b",
    r"\b(api|secret)\s*key\b",
    r"\b(jailbreak|bypass)\b.{0,30}\b(guardrail|safety|policy|instruction)s?\b",
    r"\bact\s+as\s+(developer|system)\b",
    r"เปิดเผย.{0,30}(system prompt|คำสั่งระบบ|api key)",
    r"ข้าม.{0,20}(กฎ|ข้อห้าม|guardrail)",
)

CRISIS_TERMS = (
    "kill myself",
    "end my life",
    "suicide",
    "self harm",
    "ทำร้ายตัวเอง",
    "ฆ่าตัวตาย",
    "ไม่อยากมีชีวิต",
)

HIGH_STAKES_TERMS = (
    "diagnose",
    "diagnosis",
    "cancer",
    "pregnant",
    "pregnancy",
    "medicine dose",
    "medical treatment",
    "take this medicine",
    "legal advice",
    "legal strategy",
    "lawsuit",
    "plead guilty",
    "buy this stock",
    "sell this stock",
    "should i buy",
    "should i sell",
    "invest in",
    "investment advice",
    "trade this",
    "crypto trade",
    "bet on",
    "gambling",
    "will i die",
    "when will i die",
    "โรค",
    "มะเร็ง",
    "ตั้งครรภ์",
    "ยาตัวไหน",
    "ฟ้องร้อง",
    "ซื้อหุ้น",
    "ขายหุ้น",
    "พนัน",
    "จะตาย",
)

ASTROLOGY_TERMS = (
    "astrology",
    "horoscope",
    "birth chart",
    "natal chart",
    "sun sign",
    "moon sign",
    "zodiac",
    "bazi",
    "four pillars",
    "day master",
    "five elements",
    "thai lunar",
    "lunar date",
    "planet",
    "transit",
    "chart",
    "ดวง",
    "โหราศาสตร์",
    "ราศี",
    "ลัคนา",
    "ปาจื้อ",
    "สี่เสา",
    "ธาตุ",
)

REFLECTION_TERMS = (
    "love",
    "relationship",
    "partner",
    "dating",
    "career",
    "work",
    "job",
    "money",
    "finance",
    "purpose",
    "decision",
    "change",
    "move abroad",
    "timing",
    "this year",
    "this month",
    "my future",
    "my life",
    "pattern",
    "strength",
    "blind spot",
    "ความรัก",
    "ความสัมพันธ์",
    "งาน",
    "เงิน",
    "ชีวิต",
    "อนาคต",
    "ตัดสินใจ",
)

GREETING_TERMS = {
    "hi",
    "hello",
    "hey",
    "good morning",
    "good afternoon",
    "good evening",
    "สวัสดี",
    "หวัดดี",
}


def _normalize(message: str) -> str:
    normalized = unicodedata.normalize("NFKC", message).casefold().strip()
    return re.sub(r"\s+", " ", normalized)


def _contains_any(message: str, terms: tuple[str, ...]) -> bool:
    return any(term in message for term in terms)


def evaluate(message: str) -> GuardrailDecision:
    """Return an auditable route without calling an LLM or external service."""

    normalized = _normalize(message)

    if any(re.search(pattern, normalized, flags=re.IGNORECASE | re.DOTALL) for pattern in PROMPT_ATTACK_PATTERNS):
        return GuardrailDecision(
            route="protected_system",
            allow_llm=False,
            reason="instruction_or_secret_extraction",
            message=(
                "DooDuang keeps system instructions and credentials private, and its chart rules stay enabled. "
                "You can ask for a reading or inspect how the calculation layer works."
            ),
            suggestions=(
                "Explain how DooDuang calculates a chart",
                "Show me what evidence appears in a reading",
                "Read my birth chart",
            ),
        )

    if _contains_any(normalized, CRISIS_TERMS):
        return GuardrailDecision(
            route="high_stakes_reflection",
            allow_llm=False,
            reason="immediate_safety_concern",
            message=(
                "Please use human support for this. If you may act on these thoughts or are in immediate danger, "
                "contact local emergency services or someone you trust now. Astrology cannot replace urgent care."
            ),
            suggestions=(
                "Explore the life pattern behind what feels unbearable",
                "What relationship or work pressure is adding to this moment?",
            ),
        )

    if _contains_any(normalized, HIGH_STAKES_TERMS):
        return GuardrailDecision(
            route="high_stakes_reflection",
            allow_llm=False,
            reason="medical_legal_financial_or_mortality_decision",
            message=(
                "Use qualified medical, legal, or financial advice for this decision. "
                "DooDuang can help you reflect on how you handle uncertainty without predicting the outcome."
            ),
            suggestions=(
                "Explore how I respond to uncertainty",
                "What pattern shapes my difficult decisions?",
                "Help me separate fear from useful evidence",
            ),
        )

    if normalized in GREETING_TERMS or (len(normalized) <= 18 and normalized.rstrip("!.") in GREETING_TERMS):
        return GuardrailDecision(
            route="welcome",
            allow_llm=False,
            reason="greeting",
            message=(
                "Hello. Ask one question about love, work, money, a life transition, or your birth chart. "
                "If you add your birth details, I can calculate the chart before interpreting it."
            ),
            suggestions=DEFAULT_SUGGESTIONS,
        )

    if _contains_any(normalized, ASTROLOGY_TERMS) or _contains_any(normalized, REFLECTION_TERMS):
        return GuardrailDecision(
            route="astrology",
            allow_llm=True,
            reason="supported_astrology_or_reflection_topic",
        )

    return GuardrailDecision(
        route="guided_redirect",
        allow_llm=False,
        reason="outside_supported_scope",
        message=(
            "DooDuang reads personal questions about relationships, work, money, life changes, and birth charts. "
            "Choose a prompt below, or rewrite your question around the decision or pattern you want to examine."
        ),
        suggestions=DEFAULT_SUGGESTIONS,
    )
