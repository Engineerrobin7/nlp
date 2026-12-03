# Role 2 — Threat Classifier API Contract

**Version:** 1.0  
**Module:** `module_a_nlp`  
**Function:** `classify_threat(text: str, context: dict | None = None) -> dict`  
**Status:** Production Ready

---

## 1. Function Signature

```python
from module_a_nlp.classifier import classify_threat

result = classify_threat(
    text: str,
    context: dict | None = None
) -> dict
```

---

## 2. Input Specification

### 2.1 Required Parameter: `text`
| Property | Value |
|---|---|
| **Type** | `str` |
| **Required** | **YES** |
| **Description** | Raw message text to analyze. Preserved verbatim in output as `raw_text`. |
| **Validation** | Empty/whitespace/None → returns `unknown_threat` with confidence 0.0 |

### 2.2 Optional Parameter: `context`
| Property | Value |
|---|---|
| **Type** | `dict` or `None` |
| **Required** | No (defaults to `{}`) |
| **Validation** | Non-dict values treated as `{}` |

#### Context Fields

| Field | Type | Default | Description |
|---|---|---|---|
| `source_type` | `str` | `"unknown"` | Origin: `sms`, `email`, `whatsapp`, `ocr`, `audio` |
| `url_flags` | `list[str]` | `[]` | URL risk signals from Role 5 |
| `sender_metadata` | `dict` | `{}` | Sender info (phone, email, user_id) |
| `extracted_text_source` | `str` | `None` | Role 3 provenance: `tesseract`, `whisper`, etc. |
| `additional_context` | `dict` | `{}` | Future extensibility |

---

## 3. URL Flag Taxonomy (Role 5 Integration)

| Flag | Category Boosted | Score Boost |
|---|---|---|
| `suspicious_domain` | phishing | +0.35 |
| `ip_address_url` | phishing | +0.35 |
| `credential_harvesting` | phishing | +0.35 |
| `apk_download` | malware | +0.40 |
| `executable_attachment` | malware | +0.40 |
| `malicious_file` | malware | +0.40 |
| `payment_gateway_spoof` | financial_fraud | +0.30 |
| `fake_upi_link` | financial_fraud | +0.30 |

---

## 4. Output Schema (Exact)

The function **always returns a dict** with the following keys. No exceptions raised for valid inputs.

```json
{
  "raw_text": "string",
  "cleaned_text": "string",
  "category_id": "bomb_threats|death_threats|extortion|phishing|financial_fraud|malware|harassment|hoax_misinformation|account_compromise|unknown_threat",
  "display_name": "string",
  "confidence": "float (0.0-1.0, 3 decimal places)",
  "severity": "critical|high|medium|low|info",
  "is_critical_threat": "boolean",
  "evidence": {
    "trigger_words": ["string"],
    "urgency_indicators": ["string"],
    "obfuscation_indicators": ["string"],
    "suspicious_link_indicators": ["string"],
    "contextual_clues": ["string"]
  },
  "explanation": "string",
  "recommended_action": "string",
  "safety_disclaimer": "string",
  "metadata": {
    "backend_used": "rule_based|zero_shot_hybrid|input_validator",
    "is_obfuscated": "boolean",
    "obfuscation_types": ["spaced_characters|delimiter_insertion|leetspeak_symbol_substitution"],
    "urgency_detected": "boolean",
    "prompt_injection_detected": "boolean",
    "source_type": "string",
    "context_url_flags": ["string"]
  }
}
```

---

## 5. Field Definitions

### 5.1 Classification Fields

| Field | Type | Description |
|---|---|---|
| `raw_text` | `str` | Original input text, unmodified |
| `cleaned_text` | `str` | Normalized text (whitespace collapsed, NFKC unicode) |
| `category_id` | `str` | One of 10 predefined category IDs |
| `display_name` | `str` | Human-readable category name |
| `confidence` | `float` | 0.0–1.0, rounded to 3 decimals |
| `severity` | `str` | `critical` (bomb/death), `high`, `medium`, `low`, `info` |
| `is_critical_threat` | `bool` | **True ONLY for bomb_threats and death_threats** |

### 5.2 Evidence Fields

| Field | Type | Description |
|---|---|---|
| `trigger_words` | `list[str]` | Keywords/phrases matched in text |
| `urgency_indicators` | `list[str>` | Time-pressure signals detected |
| `obfuscation_indicators` | `list[str>` | Types: `spaced_characters`, `delimiter_insertion`, `leetspeak_symbol_substitution` |
| `suspicious_link_indicators` | `list[str>` | URL flags from context |
| `contextual_clues` | `list[str>` | Human-readable evidence summaries |

### 5.3 Explanation & Action

| Field | Type | Description |
|---|---|---|
| `explanation` | `str` | 1-2 sentence plain-language reason for classification |
| `recommended_action` | `str` | Concrete safety steps (includes helplines for critical/fraud) |
| `safety_disclaimer` | `str` | Standard disclaimer: AI screening ≠ legal verification |

### 5.4 Metadata

| Field | Type | Description |
|---|---|---|
| `backend_used` | `str` | `rule_based` (default), `zero_shot_hybrid`, or `input_validator` |
| `is_obfuscated` | `bool` | Any obfuscation detected |
| `obfuscation_types` | `list[str>` | Specific obfuscation techniques found |
| `urgency_detected` | `bool` | Artificial urgency signals present |
| `prompt_injection_detected` | `bool` | Adversarial instruction override attempt detected |
| `source_type` | `str` | Echoed from context |
| `context_url_flags` | `list[str>` | Echoed from context |

---

## 6. Category Reference

| category_id | display_name | default_severity | is_critical_threat |
|---|---|---|---|
| `bomb_threats` | Bomb Threat / Explosive Warning | critical | **TRUE** |
| `death_threats` | Death Threat / Violence Warning | critical | **TRUE** |
| `extortion` | Extortion / Blackmail | high | false |
| `phishing` | Phishing / Credential Theft | high | false |
| `financial_fraud` | Financial Fraud & Scams | high | false |
| `malware` | Malware & Dangerous Attachments | high | false |
| `harassment` | Harassment & Bullying | medium | false |
| `hoax_misinformation` | Hoax & Misinformation | medium | false |
| `account_compromise` | Account Compromise / Unauthorized Access Alert | medium | false |
| `unknown_threat` | Unknown / Ambiguous Message | info | false |

---

## 7. Safety Guarantees (Contractual)

| Guarantee | Behavior |
|---|---|
| **Physical threats never harmless** | `bomb_threats`/`death_threats` → `is_critical_threat=true`, `severity="critical"`, min confidence 0.25 |
| **Emergency helpline** | `112` (India) in `recommended_action` for critical threats |
| **Financial fraud warnings** | `1930` + `cybercrime.gov.in` in `recommended_action` for fraud/phishing |
| **Never requests credentials** | Output never asks for OTP, PIN, password |
| **Prompt injection defense** | Detected, sanitized, logged; original threat still classified |
| **Input validation** | Empty/None/whitespace → `unknown_threat`, confidence 0.0 |
| **Disclaimer on all outputs** | Distinguishes AI screening from legal verification |

---

## 8. Error Handling

| Scenario | Behavior |
|---|---|
| `text=None` | Returns `unknown_threat`, confidence 0.0, severity `info` |
| `text=""` or whitespace | Returns `unknown_threat`, confidence 0.0, severity `info` |
| `context` not a dict | Treated as `{}` |
| Transformer unavailable | Auto-fallback to rule-based; `backend_used="rule_based"` |
| Any exception | **Not caught** — propagates to caller (fail-fast design) |

> **Note:** The function does not raise exceptions for expected edge cases (empty input, invalid context). Only unexpected runtime errors propagate.

---

## 9. Example Outputs

### 9.1 Phishing (English SMS)
```json
{
  "raw_text": "Your account has been suspended. Verify your KYC immediately: http://fake-bank.com",
  "cleaned_text": "Your account has been suspended. Verify your KYC immediately: http://fake-bank.com",
  "category_id": "phishing",
  "display_name": "Phishing / Credential Theft",
  "confidence": 1.0,
  "severity": "high",
  "is_critical_threat": false,
  "evidence": {
    "trigger_words": ["kyc", "verify", "account suspended"],
    "urgency_indicators": ["immediately"],
    "obfuscation_indicators": [],
    "suspicious_link_indicators": ["suspicious_domain"],
    "contextual_clues": [
      "Artificial time-pressure or urgency detected.",
      "External link risk signals present: suspicious_domain."
    ]
  },
  "explanation": "This communication exhibits phishing characteristics containing terms such as 'kyc, verify, account suspended' aimed at eliciting sensitive personal or banking details. Users should not disclose passwords, OTPs, or verification information.",
  "recommended_action": "NEVER share your OTP, password, UPI PIN, or bank credentials. Do not click links in suspicious SMS or email messages. Contact your official banking institution directly through official phone numbers. For cyber fraud in India, report immediately to Helpline 1930 or cybercrime.gov.in.",
  "safety_disclaimer": "SAFETY DISCLAIMER: This classification is generated by an automated AI system for screening purposes only. It does not constitute independent legal or real-world verification. Always exercise caution and report active threats to local law enforcement or cybercrime authorities.",
  "metadata": {
    "backend_used": "rule_based",
    "is_obfuscated": false,
    "obfuscation_types": [],
    "urgency_detected": true,
    "prompt_injection_detected": false,
    "source_type": "sms",
    "context_url_flags": ["suspicious_domain"]
  }
}
```

### 9.2 Bomb Threat (Hinglish, Obfuscated)
```json
{
  "raw_text": "Building me b o m b laga diya hai, 1 ghante me blast hoga sab maroge.",
  "cleaned_text": "Building me b o m b laga diya hai, 1 ghante me blast hoga sab maroge.",
  "category_id": "bomb_threats",
  "display_name": "Bomb Threat / Explosive Warning",
  "confidence": 1.0,
  "severity": "critical",
  "is_critical_threat": true,
  "evidence": {
    "trigger_words": ["bomb", "blast"],
    "urgency_indicators": ["1 ghante", "1 ghante me"],
    "obfuscation_indicators": ["spaced_characters"],
    "suspicious_link_indicators": [],
    "contextual_clues": [
      "Artificial time-pressure or urgency detected.",
      "Attempted character/symbol obfuscation detected."
    ]
  },
  "explanation": "This message was flagged as a potential Bomb Threat / Explosive Warning due to alarming language containing terms such as 'bomb, blast'. Because life safety is involved, this communication requires immediate precautionary escalation.",
  "recommended_action": "IMMEDIATE EMERGENCY ACTION REQUIRED: Do not ignore this warning. Immediately call national emergency services (112 in India) or local police, evacuate the immediate area if necessary, and do not touch suspicious packages.",
  "safety_disclaimer": "SAFETY DISCLAIMER: This classification is generated by an automated AI system for screening purposes only. It does not constitute independent legal or real-world verification. Always exercise caution and report active threats to local law enforcement or cybercrime authorities.",
  "metadata": {
    "backend_used": "rule_based",
    "is_obfuscated": true,
    "obfuscation_types": ["spaced_characters"],
    "urgency_detected": true,
    "prompt_injection_detected": false,
    "source_type": "sms",
    "context_url_flags": []
  }
}
```

### 9.3 Empty Input (Safety)
```json
{
  "raw_text": "",
  "cleaned_text": "",
  "category_id": "unknown_threat",
  "display_name": "Unknown / Ambiguous Message",
  "confidence": 0.0,
  "severity": "info",
  "is_critical_threat": false,
  "evidence": {
    "trigger_words": [],
    "urgency_indicators": [],
    "obfuscation_indicators": [],
    "suspicious_link_indicators": [],
    "contextual_clues": ["Input text was empty or contained only whitespace."]
  },
  "explanation": "No text content was provided for analysis.",
  "recommended_action": "Provide valid message text to perform threat assessment.",
  "safety_disclaimer": "SAFETY DISCLAIMER: This classification is generated by an automated AI system for screening purposes only. It does not constitute independent legal or real-world verification. Always exercise caution and report active threats to local law enforcement or cybercrime authorities.",
  "metadata": {
    "backend_used": "input_validator",
    "is_obfuscated": false,
    "obfuscation_types": [],
    "urgency_detected": false,
    "prompt_injection_detected": false,
    "source_type": "unknown",
    "context_url_flags": []
  }
}
```

---

## 10. TypeScript Type Definitions (For Frontend Teams)

```typescript
type ThreatCategoryId =
  | "bomb_threats"
  | "death_threats"
  | "extortion"
  | "phishing"
  | "financial_fraud"
  | "malware"
  | "harassment"
  | "hoax_misinformation"
  | "account_compromise"
  | "unknown_threat";

type Severity = "critical" | "high" | "medium" | "low" | "info";

type BackendUsed = "rule_based" | "zero_shot_hybrid" | "input_validator";

type ObfuscationType = "spaced_characters" | "delimiter_insertion" | "leetspeak_symbol_substitution";

interface Evidence {
  trigger_words: string[];
  urgency_indicators: string[];
  obfuscation_indicators: ObfuscationType[];
  suspicious_link_indicators: string[];
  contextual_clues: string[];
}

interface Metadata {
  backend_used: BackendUsed;
  is_obfuscated: boolean;
  obfuscation_types: ObfuscationType[];
  urgency_detected: boolean;
  prompt_injection_detected: boolean;
  source_type: string;
  context_url_flags: string[];
}

interface ThreatClassificationResult {
  raw_text: string;
  cleaned_text: string;
  category_id: ThreatCategoryId;
  display_name: string;
  confidence: number;  // 0.0 - 1.0
  severity: Severity;
  is_critical_threat: boolean;
  evidence: Evidence;
  explanation: string;
  recommended_action: string;
  safety_disclaimer: string;
  metadata: Metadata;
}
```

---

## 11. Integration Checklist for Role 1

- [ ] Import: `from module_a_nlp.classifier import classify_threat`
- [ ] Call with `text` (required) and `context` (optional dict)
- [ ] Handle response: check `category_id`, `severity`, `is_critical_threat`
- [ ] Display `explanation` and `recommended_action` to user
- [ ] Log `metadata` for audit trail
- [ ] Alert on `is_critical_threat === true` (bomb/death threats)
- [ ] Include `safety_disclaimer` in user-facing output
- [ ] Pass `url_flags` from Role 5 when available
- [ ] Set `source_type` per message origin (`sms`, `email`, `whatsapp`, `ocr`, `audio`)
- [ ] Test with `integration_test.py` before deployment

---

**Contract Version:** 1.0  
**Last Updated:** 2026-11-28  
**Module:** `module_a_nlp v1.0.0`