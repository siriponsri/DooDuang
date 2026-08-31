import json
from functools import lru_cache

from app.config import BASE_DIR


KNOWLEDGE_DIR = BASE_DIR / "knowledge"


@lru_cache(maxsize=1)
def load_rules() -> list[dict[str, object]]:
    rules: list[dict[str, object]] = []
    for tradition in ("thai", "chinese", "western"):
        for path in sorted((KNOWLEDGE_DIR / tradition).glob("*.json")):
            payload = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(payload, list):
                raise ValueError(f"Knowledge file must contain a list: {path.name}")
            rules.extend(payload)
    return rules


@lru_cache(maxsize=1)
def load_sources() -> list[dict[str, object]]:
    payload = json.loads((KNOWLEDGE_DIR / "sources.json").read_text(encoding="utf-8"))
    if not isinstance(payload, list):
        raise ValueError("sources.json must contain a list")
    return payload


def _matches(actual: object, expected: object) -> bool:
    if isinstance(actual, list):
        return expected in actual
    return actual == expected


def retrieve(tradition: str, data: dict[str, object]) -> list[dict[str, object]]:
    matched: list[dict[str, object]] = []
    for rule in load_rules():
        if rule.get("tradition") != tradition:
            continue
        conditions = rule.get("conditions", {})
        if all(_matches(data.get(key), expected) for key, expected in conditions.items()):
            matched.append(rule)
    return matched
