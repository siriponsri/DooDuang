from app.models.birth_profile import BirthProfile


SOURCE_ID = "pythaidate-0.2.0"
YEAR_ANIMALS = {
    "ปีชวด": "Rat",
    "ปีฉลู": "Ox",
    "ปีขาล": "Tiger",
    "ปีเถาะ": "Rabbit",
    "ปีมะโรง": "Dragon",
    "ปีมะเส็ง": "Snake",
    "ปีมะเมีย": "Horse",
    "ปีมะแม": "Goat",
    "ปีวอก": "Monkey",
    "ปีระกา": "Rooster",
    "ปีจอ": "Dog",
    "ปีกุน": "Pig",
}
THAI_DIGITS = str.maketrans("๐๑๒๓๔๕๖๗๘๙", "0123456789")


def compute(profile: BirthProfile) -> dict[str, object]:
    """Compute Thai calendrical facts; no predictive claims are produced here."""

    from pythaidate import CsDate, PakDate
    from pythaidate.julianday import date_to_julianday

    gregorian = profile.birth_date
    julian_day = date_to_julianday(gregorian)
    cs = CsDate.fromjulianday(julian_day)
    pak = PakDate(date=gregorian)
    waxing = cs.day <= 15
    phase_day = cs.day if waxing else cs.day - 15
    phase = "waxing" if waxing else "waning"
    phase_label = "Waxing" if waxing else "Waning"
    intercalation = "Intercalary month" if cs.leap_month else "Intercalary day" if cs.leap_day else "Regular lunar year"
    year_animal = YEAR_ANIMALS.get(cs.yearnaksatr, cs.yearnaksatr)
    lunar_date = (
        f"{gregorian.strftime('%A')} · Lunar month {cs.month} · "
        f"{phase_label} day {phase_day} · Chulasakarat {cs.year}"
    )

    facts = [
        {
            "key": "thai_lunar_date",
            "label": "Thai lunar date",
            "value": lunar_date,
            "source_id": SOURCE_ID,
        },
        {
            "key": "chulasakarat",
            "label": "Chulasakarat year",
            "value": cs.year,
            "source_id": SOURCE_ID,
        },
        {
            "key": "lunar_phase",
            "label": "Lunar phase",
            "value": f"{phase_label} day {phase_day}",
            "source_id": SOURCE_ID,
        },
        {
            "key": "year_animal",
            "label": "Calendar year animal",
            "value": year_animal,
            "source_id": SOURCE_ID,
        },
        {
            "key": "intercalation",
            "label": "Lunisolar year type",
            "value": intercalation,
            "source_id": SOURCE_ID,
        },
        {
            "key": "pak_code",
            "label": "Pak-kha-kha-na code",
            "value": str(pak.pakcode).translate(THAI_DIGITS),
            "source_id": SOURCE_ID,
        },
        {
            "key": "wan_phra",
            "label": "Buddhist observance day",
            "value": pak.iswanphra,
            "source_id": SOURCE_ID,
        },
    ]

    return {
        "id": "thai",
        "label": "Thai",
        "status": "ok",
        "headline": f"{phase_label} lunar phase · {year_animal} year",
        "facts": facts,
        "source_ids": [SOURCE_ID],
        "themes": [],
        "limitations": [
            "This layer contains Thai calendar facts only; it is not a complete Thai natal chart."
        ],
        "data": {
            "weekday": gregorian.strftime("%A"),
            "phase": phase,
            "phase_day": phase_day,
            "chulasakarat": cs.year,
            "year_animal": year_animal,
            "leap_month": cs.leap_month,
            "leap_day": cs.leap_day,
            "julian_day": julian_day,
        },
    }
