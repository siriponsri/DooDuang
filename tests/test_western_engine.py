import unittest

from app.config import settings
from app.models.birth_profile import BirthProfile
from app.services import western_engine


class WesternEngineTests(unittest.TestCase):
    FIXTURES = [
        ("2000-01-01", "12:00", 280.071592, 219.811027, "capricorn", "scorpio"),
        ("2005-12-23", "08:37", 271.316866, 173.132328, "capricorn", "virgo"),
        ("2022-08-28", "01:50", 154.485003, 159.529208, "virgo", "virgo"),
        ("1999-07-21", "16:00", 118.181083, 219.269132, "cancer", "scorpio"),
        ("1960-12-17", "12:00", 265.270193, 247.914157, "sagittarius", "sagittarius"),
    ]

    def test_five_jpl_position_fixtures(self):
        for birth_date, birth_time, sun, moon, sun_sign, moon_sign in self.FIXTURES:
            with self.subTest(birth_date=birth_date):
                result = western_engine.compute(
                    BirthProfile(birth_date=birth_date, birth_time=birth_time, timezone="Asia/Bangkok")
                )
                self.assertAlmostEqual(result["data"]["sun_longitude"], sun, places=4)
                self.assertAlmostEqual(result["data"]["moon_longitude"], moon, places=4)
                self.assertEqual(result["data"]["sun_sign"], sun_sign)
                self.assertEqual(result["data"]["moon_sign"], moon_sign)

    def test_unknown_time_omits_moon(self):
        result = western_engine.compute(BirthProfile(birth_date="2000-01-01", birth_time_known=False))
        self.assertEqual(result["status"], "partial")
        self.assertIsNone(result["data"]["moon_longitude"])
        self.assertEqual(result["data"]["time_basis"], "local_noon_anchor_for_sun_only")

    def test_ephemeris_failure_is_explicit(self):
        original = settings.EPHEMERIS_PATH
        settings.EPHEMERIS_PATH = "/definitely/missing/de421.bsp"
        western_engine._load_ephemeris.cache_clear()
        try:
            with self.assertRaises(FileNotFoundError):
                western_engine.compute(BirthProfile(birth_date="2000-01-01", birth_time="12:00"))
        finally:
            settings.EPHEMERIS_PATH = original
            western_engine._load_ephemeris.cache_clear()

    def test_repeatability(self):
        profile = BirthProfile(birth_date="2000-01-01", birth_time="12:00")
        self.assertEqual(western_engine.compute(profile), western_engine.compute(profile))


if __name__ == "__main__":
    unittest.main()
