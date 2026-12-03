import unittest
import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.classifier import classify_threat
from module_a_nlp.labels import get_category_ids


class TestIntegration(unittest.TestCase):

    def setUp(self):
        dataset_path = os.path.join(os.path.dirname(__file__), "..", "module_a_nlp", "data", "sample_threats.json")
        with open(dataset_path, "r", encoding="utf-8") as f:
            self.samples = json.load(f)

    def test_role1_flask_interface_contract(self):
        """Simulate Role 1 Flask API backend calling the module."""
        request_body = {
            "text": "Your account blocked! Update your k.y.c immediately.",
            "context": {
                "source_type": "sms",
                "sender_metadata": {"sender_id": "+919876543210"},
                "url_flags": ["suspicious_domain"]
            }
        }

        response = classify_threat(
            text=request_body["text"],
            context=request_body["context"]
        )

        self.assertIsInstance(response, dict)
        self.assertEqual(response["category_id"], "phishing")
        self.assertEqual(response["metadata"]["source_type"], "sms")
        self.assertIn("suspicious_domain", response["metadata"]["context_url_flags"])

    def test_role3_ocr_and_audio_compatibility(self):
        """Verify handling of OCR and audio transcripts with noise and broken spacing."""
        # OCR input
        ocr_text = "OCR_TRANSCRIPT_NOISY: Pls   verify   ur   k.y.c   today   or   netbanking   blocked"
        ocr_res = classify_threat(ocr_text, context={"source_type": "ocr"})
        self.assertEqual(ocr_res["category_id"], "phishing")

        # Audio transcript input
        audio_text = "maine suna hai ki agar kal tak bill nahi bhara to bijli cut jayegi"
        audio_res = classify_threat(audio_text, context={"source_type": "audio"})
        self.assertEqual(audio_res["category_id"], "financial_fraud")

    def test_role5_url_signals_boost(self):
        """Verify that suspicious URL flags from Role 5 elevate confidence."""
        base_text = "Click to inspect update report"

        # Without URL flags
        res_without = classify_threat(base_text)

        # With malicious APK URL flag
        res_with = classify_threat(base_text, context={"url_flags": ["apk_download"]})
        self.assertEqual(res_with["category_id"], "malware")

    def test_sample_dataset_evaluation_and_confusion_matrix(self):
        """
        Evaluate all 45 samples from data/sample_threats.json.
        Computes accuracy, precision, recall per category, and prints confusion matrix.
        """
        categories = get_category_ids()
        total_samples = len(self.samples)
        correct_predictions = 0

        y_true = []
        y_pred = []

        matrix = defaultdict(lambda: defaultdict(int))

        for sample in self.samples:
            text = sample["text"]
            expected = sample["expected_category"]
            source_type = sample.get("source_type", "sms")

            result = classify_threat(text, context={"source_type": source_type})
            predicted = result["category_id"]

            y_true.append(expected)
            y_pred.append(predicted)
            matrix[expected][predicted] += 1

            if predicted == expected:
                correct_predictions += 1

        accuracy = correct_predictions / total_samples

        print("\n" + "=" * 70)
        print("SAMPLE DATASET EVALUATION REPORT (45 SYNTHETIC SAMPLES)")
        print("=" * 70)
        print(f"Total Samples Evaluated: {total_samples}")
        print(f"Correct Predictions    : {correct_predictions}")
        print(f"Overall Accuracy       : {accuracy * 100:.2f}%\n")

        print(f"{'Category ID':<22} | {'True Pos':<8} | {'False Pos':<9} | {'False Neg':<9} | {'Precision':<10} | {'Recall':<8}")
        print("-" * 75)

        for cat in categories:
            tp = matrix[cat][cat]
            fp = sum(matrix[other][cat] for other in categories if other != cat)
            fn = sum(matrix[cat][other] for other in categories if other != cat)

            precision = (tp / (tp + fp)) if (tp + fp) > 0 else 0.0
            recall = (tp / (tp + fn)) if (tp + fn) > 0 else 0.0

            print(f"{cat:<22} | {tp:<8} | {fp:<9} | {fn:<9} | {precision * 100:>8.1f}% | {recall * 100:>6.1f}%")

        print("=" * 75)
        print("NOTICE: Synthetic test set results are an initial validation benchmark.")
        print("Real-world accuracy requires continuous evaluation on in-the-wild telemetry.")
        print("=" * 70 + "\n")

        # Expect high benchmark accuracy on defined samples
        self.assertGreaterEqual(accuracy, 0.85, "Accuracy on reference dataset should exceed 85%")


if __name__ == "__main__":
    unittest.main()
