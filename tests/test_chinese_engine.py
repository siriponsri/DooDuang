import unittest

from app.models.birth_profile import BirthProfile
from app.services.chinese_engine import compute


class ChineseEngineTests(unittest.TestCase):
    FIXTURES = [
        ("2005-12-23", "08:37", ("乙酉", "戊子", "辛巳", "壬辰")),
        ("2022-08-28", "01:50", ("壬寅", "戊申", "癸丑", "癸丑")),
        ("1988-02-15", "23:30", ("戊辰", "甲寅", "庚子", "戊子")),
        ("1999-07-21", "16:00", ("己卯", "辛未", "甲戌", "壬申")),
        ("1960-12-17", "12:00", ("庚子", "戊子", "己卯", "庚午")),
    ]

    def test_five_upstream_four_pillars_fixtures(self):
        for birth_date, birth_time, expected in self.FIXTURES:
            with self.subTest(birth_date=birth_date):
                result = compute(BirthProfile(birth_date=birth_date, birth_time=birth_time))
                actual = tuple(result["data"][key] for key in ("year_pillar", "month_pillar", "day_pillar", "hour_pillar"))
                self.assertEqual(actual, expected)

    def test_unknown_time_never_exposes_hour_pillar(self):
        result = compute(BirthProfile(birth_date="2005-12-23", birth_time_known=False))
        self.assertEqual(result["status"], "partial")
        self.assertIsNone(result["data"]["hour_pillar"])
        hour_fact = next(item for item in result["facts"] if item["key"] == "hour_pillar")
        self.assertEqual(hour_fact["precision"], "unavailable")

    def test_repeatability(self):
        profile = BirthProfile(birth_date="2005-12-23", birth_time="08:37")
        self.assertEqual(compute(profile), compute(profile))


if __name__ == "__main__":
    unittest.main()
