from app.models.birth_profile import BirthProfile


SOURCE_ID = "lunar-python-1.4.8"
STEM_ELEMENTS = {
    "甲": "wood",
    "乙": "wood",
    "丙": "fire",
    "丁": "fire",
    "戊": "earth",
    "己": "earth",
    "庚": "metal",
    "辛": "metal",
    "壬": "water",
    "癸": "water",
}
BRANCH_ELEMENTS = {
    "子": "water",
    "丑": "earth",
    "寅": "wood",
    "卯": "wood",
    "辰": "earth",
    "巳": "fire",
    "午": "fire",
    "未": "earth",
    "申": "metal",
    "酉": "metal",
    "戌": "earth",
    "亥": "water",
}
ELEMENT_LABELS = {
    "wood": "Wood",
    "fire": "Fire",
    "earth": "Earth",
    "metal": "Metal",
    "water": "Water",
}


def _element_summary(pillars: list[str]) -> tuple[dict[str, int], list[str]]:
    counts = {element: 0 for element in ELEMENT_LABELS}
    for pillar in pillars:
        if len(pillar) != 2:
            continue
        counts[STEM_ELEMENTS[pillar[0]]] += 1
        counts[BRANCH_ELEMENTS[pillar[1]]] += 1
    highest = max(counts.values()) if pillars else 0
    dominant = [key for key, value in counts.items() if value == highest and highest > 0]
    return counts, dominant


def compute(profile: BirthProfile) -> dict[str, object]:
    """Compute Four Pillars from local civil date/time using lunar_python."""

    from lunar_python import Solar

    t = profile.birth_time
    hour = t.hour if profile.birth_time_known and t else 12
    minute = t.minute if profile.birth_time_known and t else 0
    second = t.second if profile.birth_time_known and t else 0
    solar = Solar.fromYmdHms(
        profile.birth_date.year,
        profile.birth_date.month,
        profile.birth_date.day,
        hour,
        minute,
        second,
    )
    eight_char = solar.getLunar().getEightChar()
    year_pillar = eight_char.getYear()
    month_pillar = eight_char.getMonth()
    day_pillar = eight_char.getDay()
    hour_pillar = eight_char.getTime() if profile.birth_time_known else None
    available_pillars = [year_pillar, month_pillar, day_pillar]
    if hour_pillar:
        available_pillars.append(hour_pillar)
    counts, dominant = _element_summary(available_pillars)
    stems = [pillar[0] for pillar in available_pillars]
    branches = [pillar[1] for pillar in available_pillars]
    count_text = " · ".join(f"{ELEMENT_LABELS[key]} {counts[key]}" for key in ELEMENT_LABELS)

    facts = [
        {"key": "year_pillar", "label": "Year Pillar", "value": year_pillar, "source_id": SOURCE_ID},
        {"key": "month_pillar", "label": "Month Pillar", "value": month_pillar, "source_id": SOURCE_ID},
        {"key": "day_pillar", "label": "Day Pillar", "value": day_pillar, "source_id": SOURCE_ID},
        {
            "key": "hour_pillar",
            "label": "Hour Pillar",
            "value": hour_pillar,
            "source_id": SOURCE_ID,
            "precision": "exact" if hour_pillar else "unavailable",
            "note": None if hour_pillar else "Birth time is unknown, so the Hour Pillar is omitted.",
        },
        {"key": "five_elements", "label": "Five Elements in computed pillars", "value": count_text, "source_id": SOURCE_ID},
        {"key": "day_master", "label": "Day Master stem", "value": day_pillar[0], "source_id": SOURCE_ID},
    ]
    status = "ok" if hour_pillar else "partial"
    limitations = [
        "Uses the entered civil clock time and does not yet apply true solar-time correction for birthplace longitude."
    ]
    if not hour_pillar:
        limitations.append("Birth time is unknown, so only the Year, Month, and Day Pillars are shown.")

    return {
        "id": "chinese",
        "label": "BaZi",
        "status": status,
        "headline": " ".join(available_pillars),
        "facts": facts,
        "source_ids": [SOURCE_ID],
        "themes": [],
        "limitations": limitations,
        "data": {
            "year_pillar": year_pillar,
            "month_pillar": month_pillar,
            "day_pillar": day_pillar,
            "hour_pillar": hour_pillar,
            "heavenly_stems": stems,
            "earthly_branches": branches,
            "five_elements": counts,
            "dominant_elements": dominant,
            "day_master": day_pillar[0],
            "day_master_element": STEM_ELEMENTS[day_pillar[0]],
            "time_basis": "local_civil_time" if profile.birth_time_known else "date_only_noon_anchor_not_exposed",
        },
    }
