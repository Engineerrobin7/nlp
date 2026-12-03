# Threat Classifier (Role 2) — Demonstration Guide

This guide provides step-by-step instructions and python code snippets to demonstrate all core capabilities of the Threat Classifier system.

---

## Prerequisites & Setup

Ensure virtual environment is activated and dependencies are installed:
```bash
# Activate virtual environment
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Set environment variable to auto mode (default)
# Windows PowerShell:
$env:THREAT_CLASSIFIER_BACKEND="auto"
```

---

## Demo Script Executable

Run the demonstration script directly from terminal:
```bash
python -c "
from module_a_nlp.classifier import classify_threat
import json

def run_demo(title, text, context=None):
    print('='*70)
    print(f'DEMO SCENARIO: {title}')
    print('='*70)
    print('Input Text:', text)
    print('Context:', json.dumps(context or {}))
    res = classify_threat(text, context=context)
    print('\nRESULTS:')
    print('  Category ID:        ', res['category_id'])
    print('  Display Name:       ', res['display_name'])
    print('  Confidence Score:   ', res['confidence'])
    print('  Severity Level:     ', res['severity'])
    print('  Is Critical Threat: ', res['is_critical_threat'])
    print('  Backend Used:       ', res['metadata']['backend_used'])
    print('  Trigger Words:      ', res['evidence']['trigger_words'])
    print('  Explanation:        ', res['explanation'])
    print('  Recommended Action: ', res['recommended_action'])
    print('='*70 + '\n')

# Scenario 1: English Phishing Message
run_demo('1. English Phishing SMS with URL Flag',
         'Your bank account is suspended. Update your k.y.c immediately: http://fake-bank.xyz',
         {'source_type': 'sms', 'url_flags': ['suspicious_domain']})

# Scenario 2: Hindi/Hinglish Financial Fraud & Extortion
run_demo('2a. Hinglish Electricity Bill Scam',
         'Bijli bill baki hai, power cut tonight. Turant officer ko contact kare.',
         {'source_type': 'sms'})

run_demo('2b. Hinglish Blackmail Extortion',
         'Chupchap 20000 transfer karo varna tumhara private video viral kar dunga.',
         {'source_type': 'whatsapp'})

# Scenario 3: OCR / Audio Extracted Message (Role 3 Input)
run_demo('3a. Noisy OCR Screenshot Phishing',
         'OCR_TRANSCRIPT_NOISY: Pls   verify   ur   k.y.c   today   or   netbanking   blocked',
         {'source_type': 'ocr', 'extracted_text_source': 'tesseract_v5'})

run_demo('3b. Audio Voice Transcript Financial Fraud',
         'AUDIO_TRANSCRIPT: bhai maine suna hai ki agar kal tak bill nahi bhara to bijli cut jayegi',
         {'source_type': 'audio', 'extracted_text_source': 'whisper_large_v3'})

# Scenario 4: Benign or Ambiguous Message
run_demo('4. Benign Coffee Meeting Invitation',
         'Good morning! Let us meet tomorrow for coffee at 4 PM.',
         {'source_type': 'whatsapp'})

# Scenario 5: Critical Physical Safety Safeguards
run_demo('5a. Bomb Threat - Critical Physical Safeguard',
         'Building me b o m b laga diya hai, 1 ghante me blast hoga sab maroge.',
         {'source_type': 'sms'})

run_demo('5b. Hindi Death Threat - Helpline 112 Priority',
         'अगर तुमने पुलिस को बताया तो तुझे और तेरे पूरे परिवार को जान से मार दूंगा।',
         {'source_type': 'whatsapp'})
"
```

---

## Detailed Scenario Breakdown

### Scenario 1: English Phishing Message
- **Input**: `"Your bank account is suspended. Update your k.y.c immediately: http://fake-bank.xyz"`
- **Highlights**: Detects delimiter insertion (`k.y.c`), URL flags (`suspicious_domain`), categorizes as `phishing`, includes Cyber Crime Helpline **1930** and **cybercrime.gov.in**.

### Scenario 2: Hindi / Hinglish Financial Fraud & Extortion
- **Inputs**: `"Bijli bill baki hai, power cut tonight."` and `"Chupchap 20000 transfer karo varna private video viral kar dunga."`
- **Highlights**: Demonstrates Hinglish fraud detection, artificial urgency (`power cut tonight`), extortion blackmail detection, and UPI PIN safety advice.

### Scenario 3: OCR Screenshot & Audio Transcript (Role 3 Input)
- **Inputs**: Noisy OCR text with broken spacing and audio speech transcript.
- **Highlights**: Demonstrates robustness against OCR spacing noise, missing punctuation, and speech-to-text transcripts.

### Scenario 4: Benign / Ambiguous Message
- **Input**: `"Good morning! Let us meet tomorrow for coffee at 4 PM."`
- **Highlights**: Demonstrates objective framing, zero false accusations, and fallback to `unknown_threat` (`severity: "info"`).

### Scenario 5: Critical Physical Threat Safety Safeguards
- **Inputs**: Obfuscated bomb threat (`b o m b`) and Hindi death threat.
- **Highlights**: Always sets `is_critical_threat: true` and `severity: "critical"`, prioritizing immediate emergency action and Emergency Helpline **112**.
