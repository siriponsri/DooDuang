from datetime import date, time
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, field_validator, model_validator


class BirthProfile(BaseModel):
    """A deliberately small birth profile used by deterministic engines."""

    birth_date: date
    birth_time: time | None = None
    birth_time_known: bool = True
    place: str | None = Field(default=None, max_length=160)
    timezone: str = Field(default="Asia/Bangkok", min_length=1, max_length=64)
    nickname: str | None = Field(default=None, max_length=60)

    @field_validator("birth_date")
    @classmethod
    def validate_birth_date(cls, value: date) -> date:
        if value.year < 1900:
            raise ValueError("Birth dates before 1900 are not supported")
        if value > date.today():
            raise ValueError("Birth date cannot be in the future")
        return value

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except ZoneInfoNotFoundError as exc:
            raise ValueError("Unknown timezone; use an IANA name such as Asia/Bangkok") from exc
        return value

    @field_validator("place", "nickname")
    @classmethod
    def trim_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed or None

    @model_validator(mode="after")
    def normalize_time_state(self) -> "BirthProfile":
        if not self.birth_time_known or self.birth_time is None:
            self.birth_time_known = False
            self.birth_time = None
        return self

    def safe_summary(self) -> dict[str, object]:
        """Profile information safe for APIs and the LLM context."""

        return {
            "birth_date": self.birth_date.isoformat(),
            "birth_time_known": self.birth_time_known,
            "birth_time": self.birth_time.isoformat(timespec="minutes")
            if self.birth_time_known and self.birth_time
            else None,
            "timezone": self.timezone,
            "place_provided": bool(self.place),
        }
