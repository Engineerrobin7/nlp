import unittest
import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.labels import (
    THREAT_CATEGORIES,
    SEVERITY_LEVELS,
    get_all_categories,
    get_category_ids,
    get_category,
    is_critical_category
)

EXPECTED_CATEGORIES = [
    "bomb_threats",
    "death_threats",
    "extortion",
    "phishing",
    "financial_fraud",
    "malware",
    "harassment",
    "hoax_misinformation",
    "account_compromise",
    "unknown_threat"
]


class TestLabels(unittest.TestCase):

    def test_ten_categories_exist(self):
        cat_ids = get_category_ids()
        self.assertEqual(len(cat_ids), 10, "System must define exactly 10 threat categories.")
        for expected in EXPECTED_CATEGORIES:
            self.assertIn(expected, cat_ids, f"Category '{expected}' must be present in labels.")

    def test_category_schema_completeness(self):
        required_keys = [
            "category_id",
            "display_name",
            "description",
            "default_severity",
            "is_critical_physical_threat",
            "english_keywords",
            "hindi_keywords",
            "hinglish_keywords",
            "contextual_indicators",
            "recommended_action"
        ]

        all_cats = get_all_categories()
        for cat_id, meta in all_cats.items():
            for key in required_keys:
                self.assertIn(key, meta, f"Category '{cat_id}' missing required key: '{key}'")

            self.assertIn(meta["default_severity"], SEVERITY_LEVELS,
                          f"Category '{cat_id}' severity '{meta['default_severity']}' not in {SEVERITY_LEVELS}")

    def test_critical_categories_identified(self):
        self.assertTrue(is_critical_category("bomb_threats"))
        self.assertTrue(is_critical_category("death_threats"))
        self.assertFalse(is_critical_category("phishing"))
        self.assertFalse(is_critical_category("unknown_threat"))

    def test_get_category_helper(self):
        phishing = get_category("phishing")
        self.assertIsNotNone(phishing)
        self.assertEqual(phishing["category_id"], "phishing")

        non_existent = get_category("non_existent_category")
        self.assertIsNone(non_existent)


if __name__ == "__main__":
    unittest.main()
