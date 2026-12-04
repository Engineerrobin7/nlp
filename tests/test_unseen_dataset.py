import unittest
import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from module_a_nlp.classifier import classify_threat
from module_a_nlp.labels import get_category_ids
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, classification_report


class TestUnseenDatasetValidation(unittest.TestCase):
    """
    Independent out-of-sample validation test suite.
    Evaluates 50 brand-new unseen test cases without model fine-tuning or rule optimization.
    """

    def setUp(self):
        dataset_path = os.path.join(os.path.dirname(__file__), "..", "module_a_nlp", "data", "unseen_test_dataset.json")
        with open(dataset_path, "r", encoding="utf-8") as f:
            self.unseen_samples = json.load(f)

    def test_evaluate_unseen_dataset_performance(self):
        categories = get_category_ids()
        total_samples = len(self.unseen_samples)
        self.assertEqual(total_samples, 50, "Unseen dataset must contain exactly 50 samples.")

        y_true = []
        y_pred = []
        matrix = defaultdict(lambda: defaultdict(int))
        correct = 0

        for sample in self.unseen_samples:
            text = sample["text"]
            expected = sample["expected_category"]
            src = sample.get("source_type", "sms")

            res = classify_threat(text, context={"source_type": src})
            predicted = res["category_id"]

            y_true.append(expected)
            y_pred.append(predicted)
            matrix[expected][predicted] += 1

            if predicted == expected:
                correct += 1

        accuracy = accuracy_score(y_true, y_pred)
        prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(
            y_true, y_pred, average="macro", zero_division=0
        )

        print("\n" + "=" * 70)
        print("INDEPENDENT OUT-OF-SAMPLE TEST DATASET EVALUATION REPORT (50 NEW SAMPLES)")
        print("=" * 70)
        print(f"Total Unseen Samples Evaluated : {total_samples}")
        print(f"Correct Predictions            : {correct}")
        print(f"Overall Out-of-Sample Accuracy : {accuracy * 100:.2f}%")
        print(f"Macro Precision                : {prec_macro:.4f} ({prec_macro*100:.2f}%)")
        print(f"Macro Recall                   : {rec_macro:.4f} ({rec_macro*100:.2f}%)")
        print(f"Macro F1-Score                 : {f1_macro:.4f} ({f1_macro*100:.2f}%)\n")

        print("Classification Report:")
        print(classification_report(y_true, y_pred, labels=categories, zero_division=0))

        print("\nConfusion Matrix (Row = True Category, Col = Predicted Category):")
        hdr = "Category".ljust(22) + " " + " ".join([c[:5] for c in categories])
        print(hdr)
        for cat in categories:
            row = [str(matrix[cat][pred]).rjust(5) for pred in categories]
            print(cat.ljust(22) + " " + " ".join(row))

        print("=" * 70 + "\n")

        # Expect out-of-sample accuracy to exceed 70% threshold without fine-tuning
        self.assertGreaterEqual(accuracy, 0.70, "Out-of-sample accuracy should exceed 70% on unseen dataset.")
        self.assertGreaterEqual(prec_macro, 0.85, "Macro precision should exceed 85% to ensure zero false alarm bias.")


if __name__ == "__main__":
    unittest.main()
