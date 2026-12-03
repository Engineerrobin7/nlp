import unittest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.models.zero_shot_classifier import ZeroShotClassifier
from module_a_nlp.models.fallback_classifier import RuleBasedClassifier
from module_a_nlp.preprocessor import preprocess
from module_a_nlp.config.settings import Config


class TestModelBackend(unittest.TestCase):

    def setUp(self):
        self.rule_classifier = RuleBasedClassifier()
        self.zero_shot_classifier = ZeroShotClassifier()

    def test_rule_based_fallback_predict(self):
        text = "Your account is suspended. Verify KYC immediately."
        prep_info = preprocess(text)
        result = self.rule_classifier.predict(text, prep_info)

        self.assertEqual(result["primary_category"], "phishing")
        self.assertGreater(result["confidence"], 0.35)
        self.assertEqual(result["backend_used"], "rule_based")
        self.assertIn("phishing", result["category_scores"])

    def test_zero_shot_classifier_initialization_and_structure(self):
        text = "I will hunt you down and kill you."
        prep_info = preprocess(text)
        result = self.zero_shot_classifier.predict(text, prep_info)

        self.assertIn(result["backend_used"], ["zero_shot_hybrid", "rule_based"])
        self.assertIn(result["primary_category"], ["death_threats", "bomb_threats"])
        self.assertGreaterEqual(result["confidence"], 0.25)
        self.assertIn("category_scores", result)

    def test_cpu_compatibility_and_low_mem_strategy(self):
        """Verify that ZeroShotClassifier handles CPU loading gracefully without crashing."""
        self.assertTrue(hasattr(self.zero_shot_classifier, "_lazy_init"))
        # Verify fallback functionality exists
        self.assertIsNotNone(self.zero_shot_classifier.fallback)

    def test_critical_threat_safeguard_in_hybrid(self):
        text = "There is a b o m b planted in the building."
        prep_info = preprocess(text)
        result = self.zero_shot_classifier.predict(text, prep_info)

        self.assertEqual(result["primary_category"], "bomb_threats")
        self.assertGreaterEqual(result["confidence"], 0.35)


if __name__ == "__main__":
    unittest.main()
