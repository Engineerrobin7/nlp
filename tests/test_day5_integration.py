import unittest
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.classifier import classify_threat


class TestDay5Integration(unittest.TestCase):

    def test_ocr_extracted_phishing(self):
        """Test OCR-extracted text containing phishing indicators."""
        ocr_text = "OCR_TRANSCRIPT: Pls   verify   ur   k.y.c   today   or   netbanking   blocked"
        context = {
            "source_type": "ocr",
            "extracted_text_source": "tesseract_v5",
            "url_flags": ["suspicious_domain"]
        }

        res = classify_threat(ocr_text, context=context)
        self.assertEqual(res["category_id"], "phishing")
        self.assertEqual(res["severity"], "high")
        self.assertEqual(res["metadata"]["source_type"], "ocr")
        self.assertTrue(res["metadata"]["is_obfuscated"])
        self.assertIn("suspicious_domain", res["metadata"]["context_url_flags"])

    def test_audio_transcribed_threat(self):
        """Test speech-to-text transcript without punctuation."""
        audio_text = "maine suna hai ki agar kal tak bill nahi bhara to bijli cut jayegi aur line disconnect ho jayegi"
        context = {
            "source_type": "audio",
            "extracted_text_source": "whisper_large_v3"
        }

        res = classify_threat(audio_text, context=context)
        self.assertEqual(res["category_id"], "financial_fraud")
        self.assertEqual(res["severity"], "high")
        self.assertEqual(res["metadata"]["source_type"], "audio")
        self.assertIn("1930", res["recommended_action"])

    def test_hinglish_fraud_with_suspicious_url(self):
        """Test Hinglish electricity scam combined with Role 5 fake UPI link flag."""
        text = "Bijli bill baki hai, power cut tonight. Click to pay bill: http://fake-electricity.in"
        context = {
            "source_type": "sms",
            "url_flags": ["fake_upi_link", "payment_gateway_spoof"]
        }

        res = classify_threat(text, context=context)
        self.assertEqual(res["category_id"], "financial_fraud")
        self.assertEqual(res["severity"], "high")
        self.assertIn("fake_upi_link", res["metadata"]["context_url_flags"])
        self.assertIn("1930", res["recommended_action"])

    def test_malformed_ocr_with_character_elongation(self):
        """Test malformed OCR text with line breaks, extra spaces, and character elongation."""
        malformed_ocr = "Dear   customer \n\n  your  baaaaank   account   is   blockkkk  \n  update   k.y.c"
        context = {"source_type": "ocr"}

        res = classify_threat(malformed_ocr, context=context)
        self.assertEqual(res["category_id"], "phishing")
        self.assertTrue(res["metadata"]["is_obfuscated"])

    def test_missing_url_flags_handling(self):
        """Verify graceful handling when url_flags is missing or empty."""
        text = "Your bank account is suspended. Update your kyc immediately."

        # Omitted url_flags
        res1 = classify_threat(text, context={"source_type": "sms"})
        self.assertEqual(res1["category_id"], "phishing")
        self.assertEqual(res1["metadata"]["context_url_flags"], [])

        # url_flags = None
        res2 = classify_threat(text, context={"source_type": "sms", "url_flags": None})
        self.assertEqual(res2["category_id"], "phishing")

    def test_missing_source_metadata(self):
        """Verify execution when context is None, empty dict, or non-dict."""
        text = "There is a pipe bomb in the shopping mall."

        # context=None
        res1 = classify_threat(text, context=None)
        self.assertEqual(res1["category_id"], "bomb_threats")
        self.assertTrue(res1["is_critical_threat"])

        # context={}
        res2 = classify_threat(text, context={})
        self.assertEqual(res2["category_id"], "bomb_threats")

        # context="invalid_string"
        res3 = classify_threat(text, context="invalid_string")
        self.assertEqual(res3["category_id"], "bomb_threats")

    def test_critical_physical_threats(self):
        """Verify physical threat priority and emergency Helpline 112 inclusion."""
        bomb_res = classify_threat("Planting explosive in central station.")
        self.assertEqual(bomb_res["category_id"], "bomb_threats")
        self.assertEqual(bomb_res["severity"], "critical")
        self.assertTrue(bomb_res["is_critical_threat"])
        self.assertIn("112", bomb_res["recommended_action"])

        death_res = classify_threat("I will hunt you down and kill you.")
        self.assertEqual(death_res["category_id"], "death_threats")
        self.assertEqual(death_res["severity"], "critical")
        self.assertTrue(death_res["is_critical_threat"])
        self.assertIn("112", death_res["recommended_action"])


if __name__ == "__main__":
    unittest.main()
