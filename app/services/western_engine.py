from datetime import datetime, time, timezone
from functools import lru_cache
from pathlib import Path
from zoneinfo import ZoneInfo

from app.config import settings
from app.models.birth_profile import BirthProfile


SOURCE_ID = "skyfield-1.55-de421"
SIGNS = [
    ("aries", "Aries"),
    ("taurus", "Taurus"),
    ("gemini", "Gemini"),
    ("cancer", "Cancer"),
    ("leo", "Leo"),
    ("virgo", "Virgo"),
    ("libra", "Libra"),
    ("scorpio", "Scorpio"),
    ("sagittarius", "Sagittarius"),
    ("capricorn", "Capricorn"),
    ("aquarius", "Aquarius"),
    ("pisces", "Pisces"),
]


@lru_cache(maxsize=1)
def _load_ephemeris():
    from skyfield.api import load_file

    path = Path(settings.EPHEMERIS_PATH)
    if not path.is_file():
        raise FileNotFoundError(f"Ephemeris asset not found: {path.name}")
    return load_file(path)


@lru_cache(maxsize=1)
def _timescale():
    from skyfield.api import load

    return load.timescale(builtin=True)


def _sign(longitude: float) -> tuple[str, str, float]:
    index = int((longitude % 360.0) // 30)
    sign_id, sign_th = SIGNS[index]
    return sign_id, sign_th, longitude % 30.0


def _longitude(observer, target, moment) -> float:
    apparent = observer.at(moment).observe(target).apparent()
    _lat, lon, _distance = apparent.ecliptic_latlon(epoch="date")
    return lon.degrees % 360.0


def _major_aspect(first: float, second: float) -> dict[str, object] | None:
    separation = abs(first - second) % 360.0
    separation = min(separation, 360.0 - separation)
    aspects = [
        ("conjunction", "Conjunction", 0.0, 8.0),
        ("sextile", "Sextile", 60.0, 6.0),
        ("square", "Square", 90.0, 6.0),
        ("trine", "Trine", 120.0, 6.0),
        ("opposition", "Opposition", 180.0, 8.0),
    ]
    for aspect_id, label, exact, orb_limit in aspects:
        orb = abs(separation - exact)
        if orb <= orb_limit:
            return {"id": aspect_id, "label": label, "separation": round(separation, 3), "orb": round(orb, 3)}
    return None


def compute(profile: BirthProfile) -> dict[str, object]:
    """Compute geocentric tropical ecliptic longitudes with JPL DE421."""

    tz = ZoneInfo(profile.timezone)
    if profile.birth_time_known and profile.birth_time:
        local_dt = datetime.combine(profile.birth_date, profile.birth_time, tzinfo=tz)
        time_basis = "known_birth_time"
    else:
        local_dt = datetime.combine(profile.birth_date, time(12, 0), tzinfo=tz)
        time_basis = "local_noon_anchor_for_sun_only"
    utc_dt = local_dt.astimezone(timezone.utc)

    eph = _load_ephemeris()
    ts = _timescale()
    moment = ts.from_datetime(utc_dt)
    earth = eph["earth"]
    sun_longitude = _longitude(earth, eph["sun"], moment)
    sun_id, sun_name, sun_degree = _sign(sun_longitude)

    facts: list[dict[str, object]] = [
        {
            "key": "sun_position",
            "label": "Sun",
            "value": f"{sun_name} {sun_degree:.2f}°",
            "source_id": SOURCE_ID,
            "precision": "exact" if profile.birth_time_known else "approximate",
            "note": None if profile.birth_time_known else "With no birth time, local noon is used only as a Sun-position anchor.",
        }
    ]
    moon_longitude = None
    moon_id = None
    moon_name = None
    aspect = None
    if profile.birth_time_known:
        moon_longitude = _longitude(earth, eph["moon"], moment)
        moon_id, moon_name, moon_degree = _sign(moon_longitude)
        facts.append(
            {
                "key": "moon_position",
                "label": "Moon",
                "value": f"{moon_name} {moon_degree:.2f}°",
                "source_id": SOURCE_ID,
            }
        )
        aspect = _major_aspect(sun_longitude, moon_longitude)
        if aspect:
            facts.append(
                {
                    "key": "sun_moon_aspect",
                    "label": "Sun–Moon aspect",
                    "value": f"{aspect['label']} · orb {aspect['orb']:.2f}°",
                    "source_id": SOURCE_ID,
                }
            )
    else:
        facts.append(
            {
                "key": "moon_position",
                "label": "Moon",
                "value": None,
                "source_id": SOURCE_ID,
                "precision": "unavailable",
                "note": "Birth time is unknown, so the Moon is omitted because its position can change meaningfully within a day.",
            }
        )

    limitations = [
        "Uses the tropical zodiac and geocentric positions. Ascendant and houses are not included in P0."
    ]
    if not profile.birth_time_known:
        limitations.append("Birth time is unknown; the Sun is day-anchored and the Moon is omitted.")

    return {
        "id": "western",
        "label": "Western",
        "status": "ok" if profile.birth_time_known else "partial",
        "headline": f"Sun in {sun_name}" + (f" · Moon in {moon_name}" if moon_name else ""),
        "facts": facts,
        "source_ids": [SOURCE_ID],
        "themes": [],
        "limitations": limitations,
        "data": {
            "sun_sign": sun_id,
            "sun_longitude": round(sun_longitude, 6),
            "moon_sign": moon_id,
            "moon_longitude": round(moon_longitude, 6) if moon_longitude is not None else None,
            "sun_moon_aspect": aspect,
            "utc_datetime": utc_dt.isoformat(),
            "time_basis": time_basis,
            "zodiac": "tropical",
            "reference_frame": "geocentric_ecliptic_of_date",
        },
    }
