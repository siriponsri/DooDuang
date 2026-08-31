import unittest
from datetime import date, timedelta

from pydantic import ValidationError

from app.models.birth_profile import BirthProfile
from app.services.reading_service import compute_reading


class ProfileAndSynthesisTests(unittest.TestCase):
    def test_invalid_old_birth_date(self):
        with self.assertRaises(ValidationError):
            BirthProfile(birth_date="1899-12-31")

    def test_future_birth_date(self):
        with self.assertRaises(ValidationError):
            BirthProfile(birth_date=date.today() + timedelta(days=1))

    def test_invalid_timezone(self):
        with self.assertRaises(ValidationError):
            BirthProfile(birth_date="2000-01-01", timezone="Moon/Sea")

    def test_missing_time_normalizes_to_unknown(self):
        profile = BirthProfile(birth_date="2000-01-01")
        self.assertFalse(profile.birth_time_known)
        self.assertIsNone(profile.birth_time)

    def test_reading_has_no_confidence_or_fake_consensus(self):
        reading = compute_reading(BirthProfile(birth_date="2005-12-23", birth_time="08:37"))
        serialized = str(reading).lower()
        self.assertNotIn("confidence", serialized)
        self.assertNotIn("%", serialized)
        if reading["synthesis"]["agreements"]:
            theme_sets = [set(item["themes"]) for item in reading["traditions"]]
            self.assertTrue(any(left & right for i, left in enumerate(theme_sets) for right in theme_sets[i + 1 :]))


if __name__ == "__main__":
    unittest.main()
