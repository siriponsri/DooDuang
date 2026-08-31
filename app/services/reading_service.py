import logging
from collections.abc import Callable

from app.models.birth_profile import BirthProfile
from app.models.reading import Reading
from app.services import chinese_engine, knowledge, synthesis, thai_engine, western_engine


logger = logging.getLogger(__name__)


def _unavailable(engine_id: str, label: str, message: str) -> dict[str, object]:
    return {
        "id": engine_id,
        "label": label,
        "status": "unavailable",
        "headline": message,
        "facts": [],
        "source_ids": [],
        "themes": [],
        "limitations": [message],
        "data": {},
    }


def _run_engine(engine_id: str, label: str, fn: Callable[[BirthProfile], dict[str, object]], profile: BirthProfile) -> dict[str, object]:
    try:
        return fn(profile)
    except Exception as exc:
        logger.warning("engine unavailable engine=%s error_type=%s", engine_id, type(exc).__name__)
        messages = {
            "thai": "The Thai calendar layer is unavailable, so it has been left out.",
            "chinese": "The BaZi layer is unavailable, so it has been left out.",
            "western": "The astronomical layer is unavailable, so it has been left out.",
        }
        return _unavailable(engine_id, label, messages[engine_id])


def compute_reading(profile: BirthProfile) -> dict[str, object]:
    traditions = [
        _run_engine("thai", "Thai", thai_engine.compute, profile),
        _run_engine("chinese", "BaZi", chinese_engine.compute, profile),
        _run_engine("western", "Western", western_engine.compute, profile),
    ]
    retrieved_rules: list[dict[str, object]] = []
    for tradition in traditions:
        if tradition["status"] == "unavailable":
            continue
        rules = knowledge.retrieve(str(tradition["id"]), tradition.get("data", {}))
        themes: list[str] = []
        for rule in rules:
            themes.extend(rule.get("themes", []))
            retrieved_rules.append(
                {
                    "rule_id": rule["rule_id"],
                    "tradition": rule["tradition"],
                    "interpretation": rule["interpretation"],
                    "themes": rule["themes"],
                    "source_ids": rule["source_ids"],
                }
            )
        tradition["themes"] = list(dict.fromkeys(themes))
        tradition["source_ids"] = list(
            dict.fromkeys(tradition.get("source_ids", []) + [sid for rule in rules for sid in rule.get("source_ids", [])])
        )

    available_labels = [item["label"] for item in traditions if item["status"] in {"ok", "partial"}]
    summary = (
        f"Computed the {', '.join(available_labels)} layers. Open “Reading evidence” to inspect every value used and every omission."
        if available_labels
        else "None of the three calculation layers is available, so no chart has been invented in their place."
    )
    reading = Reading(
        summary=summary,
        profile=profile.safe_summary(),
        traditions=traditions,
        synthesis=synthesis.build(traditions),
        retrieved_rules=retrieved_rules,
    )
    return reading.model_dump(mode="json")


def general_reading() -> dict[str, object]:
    return {
        "summary": "No birth profile was used for this turn, so the response stays general and does not invent a chart.",
        "profile": {},
        "traditions": [],
        "synthesis": {
            "status": "not_applicable",
            "agreements": [],
            "differences": [],
            "limitations": ["Add your birth details when you want this question read against a computed chart."],
        },
        "retrieved_rules": [],
    }
