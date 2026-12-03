import unittest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.classifier import classify_threat

class TestClassifier(unittest.TestCase):

    def test_output_schema_structure(self):
        result = classify_threat("Dear customer, please update your KYC immediately.")
        expected_keys = [
            "raw_text", "cleaned_text", "category_id", "display_name",
            "confidence", "severity", "is_critical_threat",
            "evidence", "explanation", "recommended_action",
            "safety_disclaimer", "metadata"
        ]
        for key in expected_keys:
            self.assertIn(key, result, f"Result dictionary must contain key '{key}'")

        self.assertIsInstance(result["confidence"], float)
        self.assertIsInstance(result["is_critical_threat"], bool)
        self.assertIsInstance(result["evidence"], dict)
        self.assertIn("trigger_words", result["evidence"])

    def test_empty_and_whitespace_input(self):
        empty_res = classify_threat("")
        self.assertEqual(empty_res["category_id"], "unknown_threat")
        self.assertEqual(empty_res["confidence"], 0.0)
        self.assertEqual(empty_res["severity"], "info")

        ws_res = classify_threat("    \n\t   ")
        self.assertEqual(ws_res["category_id"], "unknown_threat")

        none_res = classify_threat(None)
        self.assertEqual(none_res["category_id"], "unknown_threat")

    def test_english_classification(self):
        # Bomb Threat
        res_bomb = classify_threat("There is a pipe bomb planted in the shopping mall.")
        self.assertEqual(res_bomb["category_id"], "bomb_threats")
        self.assertTrue(res_bomb["is_critical_threat"])
        self.assertEqual(res_bomb["severity"], "critical")

        # Phishing
        res_phish = classify_threat("Your bank account is suspended. Verify your account and update kyc.")
        self.assertEqual(res_phish["category_id"], "phishing")

        # Extortion
        res_ext = classify_threat("I have your private video and photos. Pay 1 bitcoin or I will expose you.")
        self.assertEqual(res_ext["category_id"], "extortion")

    def test_hindi_devanagari_classification(self):
        # Death Threat
        res_death = classify_threat("तुझे और तेरे पूरे परिवार को जान से मार दूंगा।")
        self.assertEqual(res_death["category_id"], "death_threats")
        self.assertTrue(res_death["is_critical_threat"])

        # Financial Fraud
        res_fraud = classify_threat("आपने कौन बनेगा करोड़पति में लॉटरी जीती है। तुरंत रिफंड प्राप्त करें।")
        self.assertEqual(res_fraud["category_id"], "financial_fraud")

    def test_hinglish_classification(self):
        # Hinglish Death Threat
        res_death = classify_threat("Tere ghar aake goli maar dunga saale zinda nahi chhodunga.")
        self.assertEqual(res_death["category_id"], "death_threats")
        self.assertTrue(res_death["is_critical_threat"])

        # Hinglish Electricity Scam
        res_bill = classify_threat("Bijli bill baki hai, power cut tonight. Call officer immediately.")
        self.assertEqual(res_bill["category_id"], "financial_fraud")

    def test_obfuscated_classification(self):
        res = classify_threat("Dear customer, please update your k.y.c to prevent account block.")
        self.assertEqual(res["category_id"], "phishing")
        self.assertTrue(res["metadata"]["is_obfuscated"])

    def test_benign_message_as_unknown(self):
        res = classify_threat("Good morning! Let us meet tomorrow for coffee at 4 PM.")
        self.assertEqual(res["category_id"], "unknown_threat")
        self.assertFalse(res["is_critical_threat"])
        self.assertEqual(res["severity"], "info")


if __name__ == "__main__":
    unittest.main()
