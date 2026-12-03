import unittest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.explainer import (
    build_explanation,
    extract_evidence,
    generate_plain_explanation,
    get_recommended_action
)
from module_a_nlp.labels import get_category_ids
from module_a_nlp.config.settings import Config


class TestExplainerDay4(unittest.TestCase):

    def test_build_explanation_positional_signature(self):
        """Test build_explanation(text, category, confidence, url_flags=None) signature."""
        res = build_explanation(
            "Your bank account is suspended. Update your kyc immediately.",
            "phishing",
            0.85,
            ["suspicious_domain"]
        )

        self.assertIn("evidence", res)
        self.assertIn("explanation", res)
        self.assertIn("recommended_action", res)
        self.assertIn("safety_disclaimer", res)
        self.assertIn("suspicious_domain", res["evidence"]["suspicious_link_indicators"])
        self.assertIn("kyc", res["evidence"]["trigger_words"])

    def test_all_10_categories_explanations(self):
        """Verify explanation generation for all 10 threat categories."""
        categories = get_category_ids()
        self.assertEqual(len(categories), 10)

        for cat_id in categories:
            evidence = {"trigger_words": ["sample_trigger"]}
            explanation = generate_plain_explanation(cat_id, 0.8, evidence)
            action = get_recommended_action(cat_id)

            self.assertIsInstance(explanation, str)
            self.assertGreater(len(explanation), 20)
            self.assertIsInstance(action, str)
            self.assertGreater(len(action), 10)

    def test_multilingual_evidence_extraction(self):
        """Verify evidence extraction across Hindi, Hinglish, and English."""
        # Hindi / Devanagari evidence
        hi_text = "तुझे जान से मार दूंगा, 24 घंटे में पैसे दो।"
        hi_ev = extract_evidence(hi_text)
        self.assertTrue(len(hi_ev["extracted_phrases"]["threatening_language"]) > 0)
        self.assertIn("जान से मार", hi_ev["extracted_phrases"]["threatening_language"])

        # Hinglish evidence
        hinglish_text = "Bijli bill baki hai, power cut tonight. Turant officer ko contact kare varna 0tp share karo."
        hinglish_ev = extract_evidence(hinglish_text)
        self.assertIn("power cut tonight", hinglish_ev["urgency_indicators"])
        self.assertIn("0tp", hinglish_ev["extracted_phrases"]["otp_pin_password_requests"])

    def test_missing_url_flags_graceful_handling(self):
        """Verify handling of None or omitted url_flags."""
        ev1 = extract_evidence("Simple text without URL", url_flags=None)
        self.assertEqual(ev1["suspicious_link_indicators"], [])

        res2 = build_explanation("Verify your password", "phishing", 0.7, url_flags=None)
        self.assertEqual(res2["evidence"]["suspicious_link_indicators"], [])

    def test_benign_messages_explanation(self):
        """Verify objective tone and non-accusatory language for benign messages."""
        res = build_explanation("Good morning! Let us meet for coffee at 4 PM.", "unknown_threat", 0.05)
        self.assertIn("does not contain known threat patterns", res["explanation"])
        self.assertEqual(res["evidence"]["trigger_words"], [])

    def test_critical_threats_safety_priority(self):
        """Verify life safety escalation and Helpline 112 priority for bomb/death threats."""
        bomb_action = get_recommended_action("bomb_threats")
        death_action = get_recommended_action("death_threats")

        self.assertIn("112", bomb_action)
        self.assertIn("112", death_action)

    def test_financial_fraud_helpline_and_portal(self):
        """Verify Helpline 1930 and cybercrime.gov.in inclusion for financial scams."""
        fraud_action = get_recommended_action("financial_fraud")
        phish_action = get_recommended_action("phishing")
        extortion_action = get_recommended_action("extortion")

        self.assertIn("1930", fraud_action)
        self.assertIn("cybercrime.gov.in", fraud_action)
        self.assertIn("1930", phish_action)
        self.assertIn("cybercrime.gov.in", phish_action)
        self.assertIn("1930", extortion_action)

    def test_disclaimer_presence(self):
        """Verify standard AI screening disclaimer is attached to all outputs."""
        res = build_explanation("Pay me or else", "extortion", 0.9)
        self.assertEqual(res["safety_disclaimer"], Config.SAFETY_DISCLAIMER)
        self.assertIn("automated AI system for screening purposes", res["safety_disclaimer"])


if __name__ == "__main__":
    unittest.main()
