from collections import Counter


THEME_LABELS = {
    "initiative": "initiative and action",
    "growth": "growth",
    "reflection": "reflection",
    "release": "letting go of what is no longer useful",
    "expression": "expression",
    "visibility": "visible roles and recognition",
    "stability": "stability",
    "practicality": "practical action",
    "focus": "focus",
    "structure": "structure and boundaries",
    "adaptability": "adaptability",
    "communication": "communication",
    "care": "care and attachment",
    "relationships": "relationships",
    "balance": "balance",
    "transformation": "transformation",
    "exploration": "exploration",
    "independence": "independence",
    "ideas": "ideas and collective systems",
    "empathy": "empathy",
}


def build(traditions: list[dict[str, object]]) -> dict[str, object]:
    available = [item for item in traditions if item["status"] in {"ok", "partial"}]
    counter: Counter[str] = Counter()
    for item in available:
        counter.update(set(item.get("themes", [])))
    shared = [theme for theme, count in counter.items() if count >= 2]
    agreements = [f"At least two traditions independently surface {THEME_LABELS.get(theme, theme)}." for theme in shared]
    differences: list[str] = []
    if len(available) >= 2:
        unique_sets = {tuple(sorted(item.get("themes", []))) for item in available}
        if len(unique_sets) > 1:
            differences.append("The traditions emphasize different themes; keep those views side by side instead of forcing one answer.")
    limitations = [limitation for item in traditions for limitation in item.get("limitations", [])]
    unavailable = [item["label"] for item in traditions if item["status"] == "unavailable"]
    if unavailable:
        limitations.append(f"The {', '.join(unavailable)} layer is currently unavailable.")

    if len(available) < 2:
        status = "insufficient_data"
    elif agreements:
        status = "agreement"
    elif differences:
        status = "complementary"
    else:
        status = "mixed"
    return {
        "status": status,
        "agreements": agreements,
        "differences": differences,
        "limitations": list(dict.fromkeys(limitations)),
    }
