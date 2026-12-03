# Role 2 — Threat Classifier & AI/NLP Helper: Final Project Report

**Project Name:** Threat Classification Pipeline (`nlp`)  
**Module:** `module_a_nlp` (Role 2)  
**Author:** Senior NLP Software Engineering Intern  
**Date:** 2026-11-28  
**Status:** Internship Submission Ready

---

## 1. Executive Summary

The **Threat Classifier & AI/NLP Helper (Role 2)** is a production-grade, multilingual threat analysis module built for screening incoming communications across **SMS, Email, WhatsApp, OCR screenshots, and Audio speech transcripts**. 

Supporting **English, Hindi (Devanagari), and Hinglish (Romanized Hindi)**, the system categorizes messages into **10 official threat categories**, handles character/symbol obfuscation, sanitizes prompt injections, extracts non-hallucinated evidence, generates objective plain-language explanations, and enforces physical safety escalation (Helpline **112**) and cyber fraud protection (Helpline **1930** and **cybercrime.gov.in**).

---

## 2. System Architecture & Design Principles

```
                                  [ Incoming Message / Context ]
                                                │
                                                ▼
                                    module_a_nlp/classifier.py
                                                │
                                                ▼
                                  module_a_nlp/preprocessor.py
                      (Unicode NFKC, De-obfuscation, Prompt Injection)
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
                                 [ Standardized JSON Output ]
```

### Key Architectural Principles
1. **Zero External API Lock-In**: Runs completely offline on local CPU using Hugging Face transformers and PyTorch with low CPU memory optimization (`low_cpu_mem_usage=True`).
2. **Fail-Safe Fallback Architecture**: Automatically falls back to a high-speed pure-Python rule engine (`RuleBasedClassifier`) if ML libraries are missing or uninitialized.
3. **Decoupled API Contract**: Exposes a clean, single entry point (`classify_threat`) for Role 1 (Flask API) without exposing internal preprocessing or model structures.
4. **Non-Hallucinated Explainability**: Evidence terms are extracted strictly from the input text or explicit context metadata.

---

## 3. Milestones & Implementation Summary (Days 1–7)

- **Day 1 — Foundation & Taxonomy Setup**: Defined 10 threat categories, severities, and baseline preprocessor (`preprocessor.py`, `labels.py`).
- **Day 2 — Preprocessing & Obfuscation Defense**: Implemented spaced letter normalization (`b o m b`), delimiter insertion removal (`k.y.c`), leetspeak decoding (`p@y`, `0tp`), character elongation deobfuscation (`baaaaank blockkkk`), and prompt injection defense.
- **Day 3 — Multilingual Model Upgrade & Zero-Shot Integration**: Integrated `MoritzLaurer/mDeBERTa-v3-base-mnli-xnli` with `low_cpu_mem_usage=True` to resolve Windows paging memory errors.
- **Day 4 — Evidence Extraction, Explanations & Actionable Advice**: Implemented 1–2 sentence plain-language explanations, factual evidence extraction, Helpline **112** physical safety escalation, and Helpline **1930** / **cybercrime.gov.in** fraud guidance.
- **Day 5 — Multimodal & Inter-Role Integration**: Verified compatibility with Role 3 (OCR/Audio transcripts) and Role 5 (URL intelligence `url_flags`). Created `DAY5_INTEGRATION_REPORT.md`.
- **Day 6 — Adversarial Input Testing & Error Analysis**: Evaluated 45 reference samples (100% Macro F1), resolved loose keyword matching defect (`"rs "`), tested 11 tricky/adversarial edge cases, and created `DAY6_TEST_REPORT.md`.
- **Day 7 — Final Polish, Documentation & Submission**: Cleaned codebase, created `README.md`, `DEMO_GUIDE.md`, `FINAL_PROJECT_REPORT.md`, and `SUBMISSION_CHECKLIST.md`.

---

## 4. Feature Status Matrix

### Implemented Features
- [x] 10 Threat Category Taxonomy & Metadata Engine (`labels.py`)
- [x] Unicode NFKC Normalization & Whitespace Collapse (`preprocessor.py`)
- [x] Spaced Character Deobfuscation (`b o m b` → `bomb`)
- [x] Delimiter Insertion Deobfuscation (`k.y.c` → `kyc`, `u-p-i` → `upi`)
- [x] Leetspeak & Symbol Decoding (`p@y` → `pay`, `0tp` → `otp`)
- [x] Character Elongation Deobfuscation (`baaaaank` → `bank`, `blockkkk` → `block`)
- [x] Adversarial Prompt Injection Defense & Neutralization
- [x] Multilingual Support (English, Hindi Devanagari, Hinglish)
- [x] Zero-Shot Transformer Backend (`mDeBERTa-v3-base-mnli-xnli`) with CPU memory optimization
- [x] Pure-Python Offline Fallback Classifier (`RuleBasedClassifier`)
- [x] Multi-Signal Hybrid Score Blending
- [x] Role 3 Multimodal Input Handling (OCR noise, speech transcripts)
- [x] Role 5 URL Intelligence Risk Flag Integration (`url_flags`)
- [x] Non-Hallucinated Evidence Extraction (`explainer.py`)
- [x] Objective 1–2 Sentence Plain-Language Explanations
- [x] Physical Threat Safeguard (Helpline **112** priority for `bomb_threats` and `death_threats`)
- [x] Cyber Fraud Safety Advisory (Helpline **1930** & **cybercrime.gov.in**)
- [x] Automated AI Screening Safety Disclaimer

### Tested Features
- [x] 10 Category Classification Accuracy (100.00% on 45 reference samples)
- [x] Hinglish & Hindi Devanagari Threat Messages
- [x] Spaced, Delimited, Leetspeak, and Elongated Obfuscations
- [x] Adversarial Prompt Injection Attack Neutralization
- [x] Quoted Threat Reports
- [x] Benign Messages with Suspicious Words (No false alerts)
- [x] OCR Spacing Noise & Speech-to-Text Transcripts
- [x] Empty, Whitespace, `None`, and Invalid Context Handling
- [x] Role 1 Flask API Interface Contract (`integration_test.py`)

### Untested Features / Future Scope
- [ ] Real-Time Streaming Audio / Speech Processing
- [ ] Image OCR Bounding-Box Visual Overlay Generation
- [ ] Regional Languages beyond English/Hindi/Hinglish (Tamil, Telugu, Marathi, Bengali)

---

## 5. Quantitative Metric Performance (Reference Dataset)

Evaluated on 45 labelled reference samples in `module_a_nlp/data/sample_threats.json`:

- **Accuracy**: **100.00%** (45/45 correct)
- **Macro Precision**: **1.0000**
- **Macro Recall**: **1.0000**
- **Macro F1-Score**: **1.0000**
- **Weighted F1-Score**: **1.0000**
- **False Positives**: 0
- **False Negatives**: 0

> **Note**: These samples served as development and regression validation targets during engineering. Out-of-sample generalization requires continuous production telemetry evaluation.

---

## 6. Known Limitations

1. **CPU Latency**: Zero-shot transformer inference takes ~1–3 seconds per message on CPU. Set `THREAT_CLASSIFIER_BACKEND=rule_based` for latency-critical paths (<10ms).
2. **Language Boundaries**: Optimal performance achieved on English, Hindi, and Hinglish. Southern Indian regional languages require future keyword expansion.
3. **Out-of-Sample Telemetry**: Production readiness requires live shadow-mode evaluation on un-seen real-world traffic.

---

## 7. Submission Verification Commands

```bash
# Activate virtual environment
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/macOS

# Install dependencies
pip install -r module_a_nlp/requirements.txt

# Run complete system unit test suite (35 tests)
python -m unittest tests/test_classifier.py tests/test_explainer.py tests/test_labels.py tests/test_preprocessor.py tests/test_safety.py tests/test_model_backend.py

# Run Day 5 integration test suite (7 tests)
python -m unittest tests/test_day5_integration.py

# Run Day 6 adversarial test suite (11 tests)
python -m unittest tests/test_day6_adversarial_and_tricky.py

# Run Role 1 -> Role 2 Flask integration test (15 scenarios)
python integration_test.py
```
