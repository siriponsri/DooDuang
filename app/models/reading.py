from typing import Literal

from pydantic import BaseModel, Field


EngineStatus = Literal["ok", "partial", "unavailable"]
Precision = Literal["exact", "approximate", "unavailable"]
SynthesisStatus = Literal[
    "agreement", "complementary", "mixed", "insufficient_data", "not_applicable"
]


class Fact(BaseModel):
    key: str
    label: str
    value: str | int | float | bool | None
    source_id: str
    precision: Precision = "exact"
    note: str | None = None


class TraditionReading(BaseModel):
    id: Literal["thai", "chinese", "western"]
    label: str
    status: EngineStatus
    headline: str
    facts: list[Fact] = Field(default_factory=list)
    source_ids: list[str] = Field(default_factory=list)
    themes: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    data: dict[str, object] = Field(default_factory=dict)


class Synthesis(BaseModel):
    status: SynthesisStatus
    agreements: list[str] = Field(default_factory=list)
    differences: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)


class Reading(BaseModel):
    summary: str
    profile: dict[str, object]
    traditions: list[TraditionReading]
    synthesis: Synthesis
    retrieved_rules: list[dict[str, object]] = Field(default_factory=list)
