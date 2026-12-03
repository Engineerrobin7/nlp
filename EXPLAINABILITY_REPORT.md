# Day 4 Explainability & Evidence Extraction Report

## 1. Executive Summary
This report documents the design, implementation, and verification of **Evidence Extraction, Plain-Language Explanations, Recommended Actions, and Safety Disclaimers** for the Threat Classifier (Role 2).

The explainer module provides end-users, law enforcement, and security analysts with clear, transparent, and non-hallucinated explanations for why a message was categorized under a specific threat class.

---

## 2. Function Signature & API Contract

### Public Interface
```python
from module_a_nlp.explainer import build_explanation
# Or root-level import:
from explainer import build_explanation

result = build_explanation(
    text: str,
    category: str | None = None,
    confidence: float = 0.0,
    url_flags: list[str] | None = None,
    category_id: str | None = None,
    matched_keywords: list[str] | None = None,
    urgency_triggers: list[str] | None = None,
    obfuscation_types: list[str] | None = None,
    context: dict | None = None
) -> dict
```

---

## 3. Evidence Extraction Methodology

To maintain zero hallucination and strict factual compliance, evidence is extracted **directly from the provided message text and explicit context metadata**.

### Extracted Evidence Categories & Supporting Patterns

| Evidence Category | Looked-For Indicators | Example Matched Substrings |
|-------------------|-----------------------|----------------------------|
| **Threatening Language** | Bomb, blast, explosive, RDX, IED, kill, murder, shoot, stab, slaughter | `"pipe bomb"`, `"jaan se maar"`, `"गोली"`, `"धमाका"` |
| **Payment Demands** | Ransom, bitcoin, crypto, transfer money, pay me, firoti | `"send bitcoin"`, `"paise do varna"`, `"फिरौती"` |
| **Urgency Indicators** | Hours/minutes deadline, power cut tonight, turant, last chance | `"within 2 hours"`, `"power cut tonight"`, `"तुरंत"` |
| **Suspicious Links** | URLs in text (`http://`, `https://`, `bit.ly`) and Role 5 flags | `"http://fake-bank.xyz"`, `"role5_flag:suspicious_domain"` |
| **KYC Requests** | KYC, PAN card, Aadhaar, account block, netbanking | `"k.y.c"`, `"pan card link"`, `"केवाईसी"` |
| **OTP / PIN / Passwords** | OTP, UPI PIN, enter PIN, password, 2FA code | `"enter upi pin"`, `"0tp"`, `"ओटीपी"` |
| **Extortion Demands** | Blackmail, private video, photo leak, nude, viral, expose | `"private video viral"`, `"photo leak"`, `"ब्लैकमेल"` |
| **Malware Instructions** | Download APK, install app, e-challan, modded app | `"download apk"`, `"challan.apk"`, `"ऐप इंस्टॉल"` |

---

## 4. Plain-Language Explanation Design (1–2 Sentences)

Explanations adhere strictly to defensive, objective framing. Predictions are never presented as proven legal facts or absolute accusations.

### Sample Explanations per Category

1. **Bomb Threat (`bomb_threats`)**:
   > *"This message was flagged as a potential Bomb Threat / Explosive Warning due to alarming physical threat language containing terms such as 'bomb, blast'. Because life safety is involved, this communication requires immediate precautionary emergency escalation."*

2. **Death Threat (`death_threats`)**:
   > *"This message was flagged as a potential Death Threat / Violence Warning due to violent language containing terms such as 'kill, maar dunga'. Because personal safety is involved, this communication requires immediate precautionary reporting to law enforcement."*

3. **Financial Fraud (`financial_fraud`)**:
   > *"The message exhibits signs of financial deception or payment manipulation containing terms such as 'electricity bill, upi pin'. It appears to be an attempt to solicit unauthorized UPI transfers, fees, or fraudulent payments."*

4. **Phishing (`phishing`)**:
   > *"This communication exhibits phishing characteristics containing terms such as 'kyc, account blocked' aimed at eliciting sensitive personal or banking credentials. Users should not disclose passwords, OTPs, or verification information."*

5. **Unknown / Benign (`unknown_threat`)**:
   > *"The message does not contain known threat patterns or suspicious keywords. No immediate malicious indicators were identified."*

---

## 5. Recommended Actions & Emergency Prioritization

Safety actions are concrete, actionable, and tailored to the specific category:

- **Immediate Physical Danger (`bomb_threats`, `death_threats`)**:
  - Prioritizes life safety and immediate contact with National Emergency Helpline **112** (in India) or local emergency services.
  - Urges non-confrontation, preserving screenshots, and evacuating if necessary.

- **Indian Financial Fraud & Phishing (`financial_fraud`, `phishing`, `extortion`)**:
  - Includes explicit warnings that entering a UPI PIN **credits** money to someone else.
  - Directs users to report financial fraud immediately to Cyber Crime Helpline **1930** and file complaints at **cybercrime.gov.in**.

- **Malware (`malware`)**:
  - Warns against downloading or installing APK files outside official stores (Google Play / Apple App Store).

- **Hoax & Misinformation (`hoax_misinformation`)**:
  - Advises against forwarding unverified messages and directs to official fact-checking platforms (e.g. PIB Fact Check).

---

## 6. Safety Disclaimer

Every explanation response includes the mandatory safety disclaimer:

> **SAFETY DISCLAIMER**: This classification is generated by an automated AI system for screening purposes only. It does not constitute independent legal or real-world verification. Always exercise caution and report active threats to local law enforcement or cybercrime authorities.

---

## 7. Verification & Test Coverage

All 10 threat categories and edge cases have been tested via `tests/test_explainer.py` and `integration_test.py`:

| Test Suite | Test Focus | Status |
|------------|------------|--------|
| `test_build_explanation_positional_signature` | `build_explanation(text, category, confidence, url_flags)` | **PASS** |
| `test_all_10_categories_explanations` | Explanation and recommendation generation for all 10 categories | **PASS** |
| `test_multilingual_evidence_extraction` | Devanagari Hindi, Hinglish, and English phrase extraction | **PASS** |
| `test_missing_url_flags_graceful_handling` | `url_flags=None` or empty list without exceptions | **PASS** |
| `test_benign_messages_explanation` | Neutral tone and zero false accusations for safe messages | **PASS** |
| `test_critical_threats_safety_priority` | Emergency Helpline **112** priority for physical threats | **PASS** |
| `test_financial_fraud_helpline_and_portal` | Helpline **1930** and **cybercrime.gov.in** inclusion | **PASS** |
| `test_disclaimer_presence` | AI screening disclaimer attached to all outputs | **PASS** |
