import unittest

from app.models.birth_profile import BirthProfile
from app.services.thai_engine import compute


class ThaiEngineTests(unittest.TestCase):
    def test_known_gregorian_to_thai_fixture(self):
        result = compute(BirthProfile(birth_date="2000-01-01", birth_time_known=False))
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["data"]["chulasakarat"], 1361)
        self.assertEqual(result["data"]["julian_day"], 2451545)
        self.assertEqual(result["data"]["phase"], "waning")
        self.assertIn("Waning lunar phase", result["headline"])

    def test_intercalary_month_fixture(self):
        result = compute(BirthProfile(birth_date="2000-01-01", birth_time_known=False))
        self.assertTrue(result["data"]["leap_month"])
        self.assertFalse(result["data"]["leap_day"])

    def test_repeatability(self):
        profile = BirthProfile(birth_date="2022-08-28", birth_time_known=False)
        self.assertEqual(compute(profile), compute(profile))


if __name__ == "__main__":
    unittest.main()
