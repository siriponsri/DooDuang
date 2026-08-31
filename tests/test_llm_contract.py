import unittest

from app.config import settings
from app.models.birth_profile import BirthProfile
from app.services.llm_client import LLMProviderError, map_status
from app.services.prompt_builder import build_messages
from app.services.reading_service import compute_reading


class LlmContractTests(unittest.TestCase):
    def test_openrouter_error_mapping(self):
        self.assertEqual(map_status(401).code, "provider_unauthorized")
        self.assertEqual(map_status(429).code, "provider_rate_limited")
        self.assertEqual(map_status(503).code, "provider_unavailable")

    def test_prompt_excludes_nickname_and_place(self):
        profile = BirthProfile(
            birth_date="2005-12-23",
            birth_time="08:37",
            nickname="Private nickname",
            place="Private birthplace",
        )
        messages = build_messages(
            [{"role": "user", "content": "My private birthplace is Private birthplace."}],
            "Read my career pattern from Private birthplace",
            compute_reading(profile),
            {"route": "astrology"},
            profile,
        )
        payload = messages[-1]["content"]
        self.assertNotIn(profile.nickname, payload)
        self.assertNotIn(profile.place, payload)
        self.assertNotIn(profile.place, messages[-2]["content"])
        self.assertIn("structured_reading", payload)
        self.assertIn("do not alter or complete", payload)
        self.assertIn("<guardrail>", payload)
        self.assertIn('"route":"astrology"', payload)

    def test_no_api_key_error_shape(self):
        original = settings.LLM_API_KEY
        settings.LLM_API_KEY = ""
        try:
            from app.services.llm_client import _ensure_configured

            with self.assertRaises(LLMProviderError) as captured:
                _ensure_configured()
            self.assertEqual(captured.exception.code, "llm_not_configured")
            self.assertEqual(captured.exception.status_code, 503)
        finally:
            settings.LLM_API_KEY = original


if __name__ == "__main__":
    unittest.main()
