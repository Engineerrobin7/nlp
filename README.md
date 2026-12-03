# Threat Classifier & AI/NLP Helper (Role 2)

A production-grade, multilingual threat classification system for analyzing incoming communications (SMS, Email, WhatsApp, OCR screenshots, and Audio speech transcripts) across English, Hindi (Devanagari), and Hinglish (Romanized Hindi).

---

## 1. Project Overview & Role 2 Responsibilities

The **Threat Classifier (Role 2)** module serves as the primary text analysis engine within a multi-service threat detection pipeline:
- **Text Normalization & Obfuscation Handling**: Normalizes unicode, collapses whitespace, sanitizes prompt injections, and deobfuscates spaced characters (`b o m b`), delimiter insertions (`k.y.c`), leetspeak (`p@y`), and character elongation (`baaaaank blockkkk`).
- **Multilingual Classification**: Categorizes input messages into **10 official threat classes** using a hybrid zero-shot transformer model (`MoritzLaurer/mDeBERTa-v3-base-mnli-xnli`) and a high-speed pure-Python rule fallback.
- **Multimodal Compatibility**: Processes text originating from Role 3 (OCR screenshots & speech-to-text transcripts).
- **Contextual URL Intelligence**: Integrates structured URL risk flags (`url_flags`) provided by Role 5 (URL Intelligence).
- **Explainability & Evidence Extraction**: Extracts factual, non-hallucinated evidence terms and provides objective 1–2 sentence plain-language explanations.
- **Safety Safeguards & Actionable Recommendations**: Prioritizes emergency physical threat escalation (Helpline **112**) and cyber fraud protection (Helpline **1930** and **cybercrime.gov.in**).

---

## 2. Architecture

```
                                  [ Incoming Message / Context ]
                                                │
                                                ▼
                                    module_a_nlp/classifier.py
                                                │
                                                ▼
                                  module_a_nlp/preprocessor.py
                     (Unicode Normalization, Obfuscation, Prompt Injection)
                                                │
                                                ▼
                                   module_a_nlp/models/
                     ┌──────────────────────────┴──────────────────────────┐
                     ▼                                                     ▼
        ZeroShotClassifier (Transformer)                        RuleBasedClassifier (Fallback)
      mDeBERTa-v3-base-mnli-xnli (CPU)                         Pattern & Keyword Matcher
                     │                                                     │
                     └──────────────────────────┬──────────────────────────┘
                                                │
                                                ▼
                                  Multi-Signal Hybrid Blending
                                                │
                                                ▼
                                   module_a_nlp/explainer.py
                          (Evidence Extraction & Safety Guidance)
                                                │
                                                ▼
                                 [ Structured JSON Output ]
```

---

## 3. Ten Threat Categories & Severities

| Category ID | Display Name | Default Severity | `is_critical_threat` |
|-------------|--------------|------------------|---------------------|
| `bomb_threats` | Bomb Threat / Explosive Warning | `critical` | **True** |
| `death_threats` | Death Threat / Violence Warning | `critical` | **True** |
| `extortion` | Extortion / Blackmail | `high` | False |
| `phishing` | Phishing / Credential Theft | `high` | False |
| `financial_fraud` | Financial Fraud & Scams | `high` | False |
| `malware` | Malware & Dangerous Attachments | `high` | False |
| `harassment` | Harassment & Bullying | `medium` | False |
| `hoax_misinformation` | Hoax & Misinformation | `medium` | False |
| `account_compromise` | Account Compromise Alert | `medium` | False |
| `unknown_threat` | Unknown / Ambiguous Message | `info` | False |

---

## 4. Multilingual Support
- **English**: Full keyword rules & NLI zero-shot classification.
- **Hindi (Devanagari)**: Native script keywords for bomb threats, death threats, extortion, KBC lottery, phishing, and hoaxes.
- **Hinglish (Romanized Hindi)**: Extensive Hinglish coverage (`jaan se maar dunga`, `bijli bill baki hai`, `k.y.c`, `0tp`, `firoti`).

---

## 5. Installation & Setup

### Prerequisites
- Python 3.10+
- PyTorch (CPU or CUDA)

### Step 1: Clone Repository & Create Virtual Environment
```bash
git clone <repository_url>
cd nlp
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate
```

### Step 2: Install Dependencies
```bash
pip install -r module_a_nlp/requirements.txt
```

---

## 6. Dependencies

| Package | Purpose |
|---------|---------|
| `torch` | PyTorch backend for transformer models |
| `transformers` | Hugging Face Zero-Shot Classification Pipeline |
| `regex` | Unicode-aware pattern matching |
| `python-dotenv` | System configuration via environment variables |
| `scikit-learn` | Evaluation metrics & classification report generation |

---

## 7. Public Function Signature & Usage

### Function Signature
```python
from module_a_nlp.classifier import classify_threat
# Or root-level alias:
from classifier import classify_threat

result = classify_threat(
    text: str,
    context: dict | None = None
) -> dict
```

### Example Usage (Flask Backend / Service Call)
```python
from module_a_nlp.classifier import classify_threat

# Sample 1: English Phishing SMS
res1 = classify_threat(
    text="Your bank account is suspended. Update your k.y.c immediately: http://fake-bank.xyz",
    context={"source_type": "sms", "url_flags": ["suspicious_domain"]}
)

# Sample 2: Hindi Death Threat
res2 = classify_threat(
    text="अगर तुमने पुलिस को बताया तो तुझे और तेरे पूरे परिवार को जान से मार दूंगा।",
    context={"source_type": "whatsapp"}
)

print(res1["category_id"])  # Output: 'phishing'
print(res2["is_critical_threat"])  # Output: True
```

---

## 8. Output JSON Schema

```json
{
  "raw_text": "Original input string",
  "cleaned_text": "Normalized string",
  "category_id": "bomb_threats|death_threats|extortion|phishing|financial_fraud|malware|harassment|hoax_misinformation|account_compromise|unknown_threat",
  "display_name": "Human-readable category title",
  "confidence": 0.85,
  "severity": "critical|high|medium|low|info",
  "is_critical_threat": true,
  "evidence": {
    "trigger_words": ["word1", "word2"],
    "urgency_indicators": ["within 2 hours"],
    "obfuscation_indicators": ["delimiter_insertion"],
    "suspicious_link_indicators": ["suspicious_domain"],
    "contextual_clues": ["Artificial time-pressure or urgency detected."]
  },
  "explanation": "1-2 sentence plain-language reason for classification.",
  "recommended_action": "Actionable safety guidance with helplines (112, 1930).",
  "safety_disclaimer": "Standard automated AI screening disclaimer.",
  "metadata": {
    "backend_used": "zero_shot_hybrid|rule_based|input_validator",
    "is_obfuscated": true,
    "obfuscation_types": ["delimiter_insertion"],
    "urgency_detected": true,
    "prompt_injection_detected": false,
    "source_type": "sms|email|whatsapp|ocr|audio|unknown",
    "context_url_flags": ["suspicious_domain"]
  }
}
```

---

## 9. Model Backend & Rule-Based Fallback Status

- **Transformer Model Backend**: Uses `MoritzLaurer/mDeBERTa-v3-base-mnli-xnli` loaded via `AutoModelForSequenceClassification` with `low_cpu_mem_usage=True` to run safely on CPU.
- **Pure-Python Rule Fallback**: `RuleBasedClassifier` runs automatically if transformers are disabled or fail to load due to environment constraints.
- **Backend Configuration**: Set environment variable `THREAT_CLASSIFIER_BACKEND`:
  - `auto` (Default): Uses zero-shot transformer with automatic rule fallback.
  - `rule_based`: High-speed pure-Python rule execution (<10ms latency).
  - `zero_shot`: Forces transformer execution.

---

## 10. Running Tests

```bash
# 1. Run Complete Unit Test Suite
python -m unittest tests/test_classifier.py tests/test_explainer.py tests/test_labels.py tests/test_preprocessor.py tests/test_safety.py tests/test_model_backend.py

# 2. Run Day 5 Multimodal & Integration Tests
python -m unittest tests/test_day5_integration.py

# 3. Run Day 6 Adversarial & Tricky Input Tests
python -m unittest tests/test_day6_adversarial_and_tricky.py

# 4. Run Role 1 -> Role 2 Integration Contract Test
python integration_test.py
```

---

## 11. Known Limitations

1. **CPU Latency**: Zero-shot transformer inference takes ~1–3 seconds per message on CPU. For latency-critical paths, use `THREAT_CLASSIFIER_BACKEND=rule_based`.
2. **Language Coverage**: Primary optimization covers English, Hindi, and Hinglish. Support for Tamil, Telugu, and Marathi is planned for future iterations.
3. **Out-of-Sample Validation**: Performance has been validated on 45 synthetic reference samples (100% Macro F1). Real-world accuracy requires continuous evaluation on live production telemetry.

---

## 12. Safety Disclaimer

> **SAFETY DISCLAIMER**: This classification is generated by an automated AI system for screening purposes only. It does not constitute independent legal or real-world verification. Always exercise caution and report active threats to local law enforcement or cybercrime authorities.
