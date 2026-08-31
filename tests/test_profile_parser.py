import unittest

from app.models.birth_profile import BirthProfile
from app.services.profile_parser import extract_profile


class ProfileParserTests(unittest.TestCase):
    def test_thai_buddhist_date_time_and_place_are_captured(self):
        result = extract_profile("ฉันเกิดวันที่ 23 ธันวาคม 2548 เวลา 08:37 ที่กรุงเทพ")

        self.assertEqual(result.status, "complete")
        self.assertIsNotNone(result.profile)
        self.assertEqual(result.profile.birth_date.isoformat(), "2005-12-23")
        self.assertEqual(result.profile.birth_time.isoformat(timespec="minutes"), "08:37")
        self.assertEqual(result.profile.place, "กรุงเทพ")
        self.assertTrue(result.profile_only)

    def test_english_date_and_time_are_captured(self):
        result = extract_profile("I was born on December 23, 2005 at 08:37 in Bangkok")

        self.assertEqual(result.status, "complete")
        self.assertEqual(result.profile.birth_date.isoformat(), "2005-12-23")
        self.assertEqual(result.profile.birth_time.isoformat(timespec="minutes"), "08:37")
        self.assertEqual(result.profile.place, "Bangkok")

    def test_unambiguous_english_numeric_date_is_captured(self):
        result = extract_profile("I was born on 12/23/2005")

        self.assertEqual(result.status, "complete")
        self.assertEqual(result.profile.birth_date.isoformat(), "2005-12-23")

    def test_explicit_timezone_keeps_iana_case(self):
        result = extract_profile("I was born on 2005-12-23 at 08:37 in Asia/Bangkok")

        self.assertEqual(result.status, "complete")
        self.assertEqual(result.profile.timezone, "Asia/Bangkok")

    def test_date_only_is_valid_and_time_stays_unknown(self):
        result = extract_profile("เกิดวันที่ 23 ธันวาคม 2548")

        self.assertEqual(result.status, "complete")
        self.assertFalse(result.profile.birth_time_known)
        self.assertIsNone(result.profile.birth_time)

    def test_incomplete_date_is_never_guessed(self):
        result = extract_profile("เกิดปี 2548")

        self.assertEqual(result.status, "incomplete")
        self.assertIsNone(result.profile)
        self.assertIn("birth_date", result.missing_fields)

    def test_existing_profile_can_receive_an_exact_time(self):
        base = BirthProfile(birth_date="2000-01-01")
        result = extract_profile("เวลาเกิด 8 โมง 37 นาที", base)

        self.assertEqual(result.status, "complete")
        self.assertEqual(result.profile.birth_date.isoformat(), "2000-01-01")
        self.assertEqual(result.profile.birth_time.isoformat(timespec="minutes"), "08:37")

    def test_partial_date_does_not_overwrite_existing_profile(self):
        base = BirthProfile(birth_date="2000-01-01")
        result = extract_profile("เกิดวันที่ 23 ธันวาคม", base)

        self.assertEqual(result.status, "incomplete")
        self.assertIsNone(result.profile)

    def test_chart_question_is_not_mistaken_for_profile_input(self):
        result = extract_profile("Read my birth chart using only computed facts.")

        self.assertEqual(result.status, "none")
        self.assertFalse(result.profile_signal)

    def test_date_in_an_unrelated_question_is_not_saved_as_birth_date(self):
        result = extract_profile("What happened on December 23, 2005?")

        self.assertEqual(result.status, "none")
        self.assertFalse(result.profile_signal)

    def test_profile_plus_question_is_not_profile_only(self):
        result = extract_profile("เกิดวันที่ 23 ธันวาคม 2548 อยากรู้เรื่องความรัก")

        self.assertEqual(result.status, "complete")
        self.assertFalse(result.profile_only)


if __name__ == "__main__":
    unittest.main()
