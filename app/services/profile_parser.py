"""Extract high-confidence birth details from a chat message.

This parser is deliberately conservative. It accepts explicit dates and times
that can be represented by :class:`BirthProfile`, but never fills an omitted
day, month, year, or minute by guessing.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time
import re
import unicodedata
from typing import Literal

from pydantic import ValidationError

from app.models.birth_profile import BirthProfile


ProfileParseStatus = Literal["none", "complete", "incomplete", "ambiguous"]


@dataclass(frozen=True)
class ProfileExtraction:
    status: ProfileParseStatus
    profile: BirthProfile | None = None
    detected_fields: tuple[str, ...] = ()
    missing_fields: tuple[str, ...] = ()
    ambiguous_fields: tuple[str, ...] = ()
    profile_signal: bool = False
    profile_only: bool = False

    def model_dump(self) -> dict[str, object]:
        profile_payload = self.profile.model_dump(mode="json") if self.profile else None
        if profile_payload and profile_payload.get("birth_time"):
            profile_payload["birth_time"] = str(profile_payload["birth_time"])[:5]
        return {
            "status": self.status,
            "profile": profile_payload,
            "detected_fields": list(self.detected_fields),
            "missing_fields": list(self.missing_fields),
            "ambiguous_fields": list(self.ambiguous_fields),
            "profile_signal": self.profile_signal,
            "profile_only": self.profile_only,
        }


_THAI_DIGITS = str.maketrans("๐๑๒๓๔๕๖๗๘๙", "0123456789")

_THAI_MONTHS = {
    "มกราคม": 1,
    "ม.ค.": 1,
    "มค": 1,
    "กุมภาพันธ์": 2,
    "ก.พ.": 2,
    "กพ": 2,
    "มีนาคม": 3,
    "มี.ค.": 3,
    "มีค": 3,
    "เมษายน": 4,
    "เม.ย.": 4,
    "เมย": 4,
    "พฤษภาคม": 5,
    "พ.ค.": 5,
    "พค": 5,
    "มิถุนายน": 6,
    "มิ.ย.": 6,
    "มิย": 6,
    "กรกฎาคม": 7,
    "ก.ค.": 7,
    "กค": 7,
    "สิงหาคม": 8,
    "ส.ค.": 8,
    "สค": 8,
    "กันยายน": 9,
    "ก.ย.": 9,
    "กย": 9,
    "ตุลาคม": 10,
    "ต.ค.": 10,
    "ตค": 10,
    "พฤศจิกายน": 11,
    "พ.ย.": 11,
    "พย": 11,
    "ธันวาคม": 12,
    "ธ.ค.": 12,
    "ธค": 12,
}

_ENGLISH_MONTHS = {
    "january": 1,
    "jan": 1,
    "february": 2,
    "feb": 2,
    "march": 3,
    "mar": 3,
    "april": 4,
    "apr": 4,
    "may": 5,
    "june": 6,
    "jun": 6,
    "july": 7,
    "jul": 7,
    "august": 8,
    "aug": 8,
    "september": 9,
    "sep": 9,
    "sept": 9,
    "october": 10,
    "oct": 10,
    "november": 11,
    "nov": 11,
    "december": 12,
    "dec": 12,
}

_MONTHS = {**_THAI_MONTHS, **_ENGLISH_MONTHS}
_MONTH_PATTERN = "|".join(sorted((re.escape(month) for month in _MONTHS), key=len, reverse=True))

_BIRTH_CONTEXT = re.compile(
    r"(?:born|date\s+of\s+birth|birth(?:day|date|time|place)|"
    r"เกิด|วันเกิด|วัน\s*เดือน\s*ปีเกิด|เวลาเกิด|สถานที่เกิด|ที่เกิด)",
    re.IGNORECASE,
)
_TIME_CONTEXT = re.compile(r"(?:birth\s*time|เวลาเกิด|เวลา\s*เกิด|เกิดเวลา|เวลา)", re.IGNORECASE)
_UNKNOWN_TIME = re.compile(
    r"(?:unknown\s+time|don't\s+know\s+(?:my\s+)?birth\s*time|ไม่ทราบเวลา|ไม่รู้เวลา|ไม่แน่ใจเวลา)",
    re.IGNORECASE,
)
_QUESTION_INTENT = re.compile(
    r"(?:\?|what|why|how|can|could|would|please|tell|read|interpret|explore|"
    r"ดูดวง|ทำนาย|อยากรู้|ช่วย|ถาม|เรื่องความรัก|ความรัก|เรื่องงาน|การงาน|"
    r"อาชีพ|เงิน|อนาคต|ความสัมพันธ์|ดวงชะตา|เกิดอะไร)",
    re.IGNORECASE,
)
_YEAR_PATTERN = re.compile(r"(?<!\d)(?:19\d{2}|20\d{2}|24\d{2}|25\d{2})(?!\d)")


def _normalize(value: str) -> str:
    normalized = unicodedata.normalize("NFKC", value).translate(_THAI_DIGITS).casefold()
    return re.sub(r"\s+", " ", normalized).strip()


def _year_to_gregorian(year: int) -> int:
    # Thai Buddhist years are common in Thai birth details. The supported
    # Gregorian range makes this conversion unambiguous for 24xx/25xx input.
    return year - 543 if 2400 <= year <= 2600 else year


def _make_date(day: int, month: int, year: int) -> date | None:
    try:
        return date(_year_to_gregorian(year), month, day)
    except ValueError:
        return None


def _date_candidates(normalized: str) -> tuple[list[date], bool, bool]:
    candidates: list[date] = []
    invalid = False

    def add(day: int, month: int, year: int) -> None:
        nonlocal invalid
        value = _make_date(day, month, year)
        if value is None:
            invalid = True
        else:
            candidates.append(value)

    # ISO and Thai day/month/year notation. A slash or hyphen is explicit
    # enough in a birth-details message to use the Thai day-first convention.
    for match in re.finditer(
        r"(?<!\d)(?P<year>\d{4})[-/.](?P<month>\d{1,2})[-/.](?P<day>\d{1,2})(?!\d)",
        normalized,
    ):
        add(int(match["day"]), int(match["month"]), int(match["year"]))
    for match in re.finditer(
        r"(?<!\d)(?P<day>\d{1,2})[-/.](?P<month>\d{1,2})[-/.](?P<year>\d{4})(?!\d)",
        normalized,
    ):
        first = int(match["day"])
        second = int(match["month"])
        year = int(match["year"])
        if second > 12 >= first:
            add(second, first, year)
        else:
            add(first, second, year)

    # Named months cover both "23 ธันวาคม 2548" and "December 23, 2005".
    for match in re.finditer(
        rf"(?P<day>\d{{1,2}})(?:st|nd|rd|th)?\s+(?P<month>{_MONTH_PATTERN})[,\s]+(?:พ\.?ศ\.?\s*)?(?P<year>\d{{4}})",
        normalized,
        re.IGNORECASE,
    ):
        add(int(match["day"]), _MONTHS[match["month"]], int(match["year"]))
    for match in re.finditer(
        rf"(?P<month>{_MONTH_PATTERN})\s+(?P<day>\d{{1,2}})(?:st|nd|rd|th)?[,\s]+(?:พ\.?ศ\.?\s*)?(?P<year>\d{{4}})",
        normalized,
        re.IGNORECASE,
    ):
        add(int(match["day"]), _MONTHS[match["month"]], int(match["year"]))

    unique = list(dict.fromkeys(candidates))
    has_full_date = bool(unique) or invalid
    return unique, invalid, has_full_date


def _partial_date_signal(normalized: str, has_full_date: bool) -> bool:
    if has_full_date:
        return True
    if _BIRTH_CONTEXT.search(normalized) and _YEAR_PATTERN.search(normalized):
        return True
    if re.search(r"(?<!\d)\d{1,2}[-/.]\d{1,2}(?![-/.]\d)", normalized):
        return True
    return bool(re.search(rf"\d{{1,2}}\s+(?:{_MONTH_PATTERN})|(?:{_MONTH_PATTERN})\s+\d{{1,2}}", normalized))


def _time_candidates(normalized: str) -> tuple[list[time], bool, bool]:
    candidates: list[time] = []
    incomplete = False
    invalid = False

    def add(hour: int, minute: int, meridiem: str = "") -> None:
        nonlocal invalid
        meridiem = meridiem.casefold().strip()
        if meridiem in {"pm", "บ่าย", "เย็น", "ค่ำ", "ทุ่ม"} and hour < 12:
            hour += 12
        if meridiem in {"am", "เช้า"} and hour == 12:
            hour = 0
        if not 0 <= hour <= 23 or not 0 <= minute <= 59:
            invalid = True
            return
        candidates.append(time(hour, minute))

    # Do not treat the first two components of a dotted date as a time.
    for match in re.finditer(
        r"(?<![\d./-])(?P<hour>\d{1,2})[:.](?P<minute>\d{2})(?![:.]\d)(?:\s*(?P<meridiem>a\.?m\.?|p\.?m\.?|น\.?))?",
        normalized,
        re.IGNORECASE,
    ):
        meridiem = match["meridiem"] or ""
        add(int(match["hour"]), int(match["minute"]), meridiem.replace(".", ""))

    for match in re.finditer(
        r"(?P<hour>\d{1,2})\s*โมง(?:(?P<half>ครึ่ง)|(?:\s*(?P<minute>\d{1,2})\s*นาที?))?\s*(?P<meridiem>เช้า|บ่าย|เย็น|ค่ำ|ทุ่ม)?",
        normalized,
    ):
        if match["half"]:
            add(int(match["hour"]), 30, match["meridiem"] or "")
        elif match["minute"] is None:
            incomplete = True
        else:
            add(int(match["hour"]), int(match["minute"]), match["meridiem"] or "")

    if re.search(r"\bnoon\b|เที่ยง(?!คืน)", normalized):
        add(12, 0)
    if re.search(r"midnight|เที่ยงคืน", normalized):
        add(0, 0)

    unique = list(dict.fromkeys(candidates))
    return unique, invalid, incomplete


def _extract_timezone(message: str) -> str | None:
    match = re.search(r"\b([A-Za-z]+/[A-Za-z_]+)\b", message)
    return match[1] if match else None


def _clean_place(value: str) -> str | None:
    cleaned = re.sub(r"\s+", " ", value).strip(" \t,;:.-")
    cleaned = re.sub(
        r"\s+(?:เวลา|ตอน|และ|แต่|ฉัน|ผม|หนู|อยาก|ช่วย|อ่าน|ดูดวง|at|on|and|but|i\b|please)\b.*$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    ).strip(" \t,;:.-")
    if not cleaned or re.fullmatch(r"(?:เกิด|วันที่|วัน|time|date|in|at)", cleaned, re.IGNORECASE):
        return None
    return cleaned[:160]


def _extract_place(message: str, normalized: str) -> str | None:
    if not _BIRTH_CONTEXT.search(normalized):
        return None
    patterns = (
        r"(?:สถานที่เกิด|ที่เกิด|เกิดที่)\s*(?:คือ|อยู่ที่)?\s*([^,;!?\n]+)",
        r"(?:^|\s)ที่\s*([^,;!?\n]+)",
        r"\bborn\s+in\s+([^,;!?\n]+)",
        r"\bin\s+([^,;!?\n]+)$",
    )
    for pattern in patterns:
        match = re.search(pattern, message, re.IGNORECASE)
        if match:
            place = _clean_place(match[1])
            if place and not re.fullmatch(r"[A-Za-z]+/[A-Za-z_]+", place):
                return place
    return None


def _extract_nickname(message: str, normalized: str) -> str | None:
    patterns = (
        r"(?:เรียกฉันว่า|เรียกผมว่า|ชื่อฉันคือ|ชื่อผมคือ)\s*([^,;!?\n]+)",
        r"\bmy\s+name\s+is\s+([^,;!?\n]+)",
    )
    for pattern in patterns:
        match = re.search(pattern, message, re.IGNORECASE)
        if match:
            value = _clean_place(match[1])
            if value:
                return value[:60]
    return None


def _profile_only(normalized: str, profile_signal: bool) -> bool:
    return profile_signal and not _QUESTION_INTENT.search(normalized)


def extract_profile(message: str, base_profile: BirthProfile | None = None) -> ProfileExtraction:
    """Extract a validated profile, or return an explicit recovery state.

    A date is the only required field. Time and place remain optional, matching
    the profile API. Existing profile values are retained when a message adds
    one high-confidence field, such as a time sent in a follow-up message.
    """

    original = str(message or "")
    normalized = _normalize(original)
    dates, invalid_date, has_full_date = _date_candidates(normalized)
    partial_date = _partial_date_signal(normalized, has_full_date)
    times, invalid_time, incomplete_time = _time_candidates(normalized)
    has_time_context = bool(_TIME_CONTEXT.search(normalized))
    unknown_time = bool(_UNKNOWN_TIME.search(normalized))
    place = _extract_place(original, normalized)
    timezone = _extract_timezone(original)
    nickname = _extract_nickname(original, normalized)
    birth_context = bool(_BIRTH_CONTEXT.search(normalized))
    question_intent = bool(_QUESTION_INTENT.search(normalized))
    date_signal = partial_date and (birth_context or not question_intent)
    profile_signal = bool(
        date_signal
        or (has_full_date and (times or place or has_time_context) and (birth_context or not question_intent))
        or (has_time_context and (times or incomplete_time or unknown_time) and (birth_context or not question_intent))
        or (place and (birth_context or not question_intent))
    )

    if not profile_signal:
        return ProfileExtraction(status="none")

    detected: list[str] = []
    ambiguous: list[str] = []
    if dates:
        detected.append("birth_date")
    elif partial_date:
        detected.append("birth_date")
    if times:
        detected.append("birth_time")
    elif incomplete_time or invalid_time:
        ambiguous.append("birth_time")
    elif unknown_time:
        detected.append("birth_time")
    if place:
        detected.append("place")
    if timezone:
        detected.append("timezone")
    if nickname:
        detected.append("nickname")

    if len(dates) > 1:
        ambiguous.append("birth_date")
    if invalid_date:
        ambiguous.append("birth_date")
    if len(times) > 1:
        ambiguous.append("birth_time")

    chosen_date = dates[0] if dates and len(set(dates)) == 1 else None
    if base_profile is None and chosen_date is None:
        missing = ("birth_date",)
        return ProfileExtraction(
            status="ambiguous" if ambiguous else "incomplete",
            detected_fields=tuple(dict.fromkeys(detected)),
            missing_fields=missing,
            ambiguous_fields=tuple(dict.fromkeys(ambiguous)),
            profile_signal=True,
            profile_only=_profile_only(normalized, True),
        )

    if ambiguous or (dates and chosen_date is None):
        return ProfileExtraction(
            status="ambiguous",
            detected_fields=tuple(dict.fromkeys(detected)),
            ambiguous_fields=tuple(dict.fromkeys(ambiguous or ["birth_date"])),
            profile_signal=True,
            profile_only=_profile_only(normalized, True),
        )

    # A partial date must be completed explicitly even when a previous profile
    # exists. Follow-up messages that contain only an exact time or place can
    # still enrich that existing profile below.
    if chosen_date is None and partial_date:
        return ProfileExtraction(
            status="incomplete",
            detected_fields=tuple(dict.fromkeys(detected)),
            missing_fields=("birth_date",),
            ambiguous_fields=tuple(dict.fromkeys(ambiguous)),
            profile_signal=True,
            profile_only=_profile_only(normalized, True),
        )

    payload = base_profile.model_dump() if base_profile else {}
    if chosen_date:
        payload["birth_date"] = chosen_date
    if times:
        payload["birth_time"] = times[0]
        payload["birth_time_known"] = True
    elif unknown_time:
        payload["birth_time"] = None
        payload["birth_time_known"] = False
    if place:
        payload["place"] = place
    if timezone:
        payload["timezone"] = timezone
    if nickname:
        payload["nickname"] = nickname

    if "birth_date" not in payload:
        return ProfileExtraction(
            status="incomplete",
            detected_fields=tuple(dict.fromkeys(detected)),
            missing_fields=("birth_date",),
            ambiguous_fields=tuple(dict.fromkeys(ambiguous)),
            profile_signal=True,
            profile_only=_profile_only(normalized, True),
        )

    try:
        profile = BirthProfile(**payload)
    except ValidationError:
        return ProfileExtraction(
            status="ambiguous",
            detected_fields=tuple(dict.fromkeys(detected)),
            ambiguous_fields=tuple(dict.fromkeys(ambiguous or ["birth_date"])),
            profile_signal=True,
            profile_only=_profile_only(normalized, True),
        )

    return ProfileExtraction(
        status="complete",
        profile=profile,
        detected_fields=tuple(dict.fromkeys(detected)),
        profile_signal=True,
        profile_only=_profile_only(normalized, True),
    )
