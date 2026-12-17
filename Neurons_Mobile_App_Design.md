# Neurons Mobile App Design

## Overview
A cross-platform mobile application (iOS + Android) with Apple-inspired UI/UX design for AI-powered fraud detection and threat classification. The app integrates with the existing Neurons backend API and provides real-time threat classification, deepfake detection, phishing protection, and fake app monitoring.

## App Architecture

### 1. Core Features (Phase 1)
- **Threat Classification**: Real-time SMS/Message analysis using the Role 2 threat classifier
- **Deepfake Detection**: Audio and video deepfake identification
- **Phishing Protection**: Email and message link analysis
- **Fake App Detection**: Identifies cloned/malicious applications

### 2. Advanced Features (Phase 2)
- **Dark Web Monitoring**: Track compromised credentials
- **Fake WhatsApp/Telegram Detection**: Message authenticity verification
- **Audio Fake Detection**: Synthetic voice identification

## UI/Design System (Apple-inspired)

### Color Palette
```css
:root {
  --apple-primary: #0071E3;        /* Apple Blue */
  --apple-secondary: #5856D6;      /* Apple Purple */
  --apple-success: #34C759;        /* Green */
  --apple-warning: #FF9500;        /* Orange */
  --apple-danger: #FF3B30;         /* Red */
  --apple-background: #F5F5F7;     /* Light Gray */
  --apple-surface: #FFFFFF;        /* White */
  --apple-on-primary: #FFFFFF;     /* White text on primary */
  --apple-on-background: #1D1D1F;  /* Dark text */
  --apple-separator: #E5E5E7;      /* Dividers */
  --apple-low-emphasis: #86868B;   /* Secondary text */
}
```

### Typography
- **Primary Font**: SF Pro (iOS) / Segoe UI (Android)
- **Sizes**: 
  - Display: 34px
  - Headline: 22px
  - Body: 17px
  - Caption: 12px

### Component Library

#### 1. ThreatCard Component
```html
<div class="threat-card">
  <div class="threat-severity severity-critical">CRITICAL</div>
  <h3 class="threat-title">Bomb Threat Detected</h3>
  <p class="threat-description">Message contains explosive language requiring immediate attention</p>
  <div class="threat-metadata">
    <span>Confidence: 98%</span>
    <span>Source: SMS</span>
  </div>
</div>
```

#### 2. ActionButton (Apple Primary)
```html
<button class="action-button primary">
  Block & Report
</button>
```

#### 3. StatusChip
```html
<span class="status-chip info">Analyzing</span>
<span class="status-chip success">Safe</span>
<span class="status-chip warning">Review</span>
<span class="status-chip danger">Threat</span>
```

## Technical Architecture

### 1. App Framework
- **Cross-platform**: React Native with Expo
- **Architecture**: MVVM (Model-View-ViewModel)
- **State Management**: Redux Toolkit or Zustand

### 2. Backend Integration
```typescript
// API Client for Neurons Backend
class NeuronsAPI {
  async classifyThreat(text: string, context: ClassificationContext): Promise<ThreatResult> {
    const response = await fetch('/api/v1/classify', {
      method: 'POST',
      body: JSON.stringify({ text, context })
    });
    return response.json();
  }
  
  async detectDeepfake(audioBlob: Blob): Promise<DeepfakeResult> {
    const formData = new FormData();
    formData.append('audio', audioBlob);
    const response = await fetch('/api/v1/deepfake-detect', {
      method: 'POST',
      body: formData
    });
    return response.json();
  }
}
```

### 3. Data Flow
```
User Input → Preprocessor → Classifier API → UI Update → Action Options
     ↓
  OCR/Text Extraction (Role 3)  URL Flags (Role 5)
     ↓
  Context Enhancement → Classification → Evidence Display
```

## Feature Implementation Plan

### Feature 1: Real-time Threat Classification
**Input Methods**:
- Direct text paste
- SMS integration (via permissions)
- Share extension from messaging apps
- OCR from screenshots

**Output Display**:
- Severity indicator (critical/high/medium/info)
- Category badge (phishing, fraud, malware, etc.)
- Confidence score
- Evidence/trigger words
- Recommended actions

### Feature 2: Deepfake Detection
**Audio Input**:
- Record or upload audio file
- Real-time analysis
- Confidence score for authenticity

**Video Input**:
- Upload video file
- Frame-by-frame analysis
- Deepfake probability score

### Feature 3: Fake App Detection
**App Analysis**:
- Package name verification
- Permission analysis
- Behavior pattern matching
- Store authenticity check

### Feature 4: Dark Web Monitoring
**Email Domain Scan**:
- User provides email/domain
- Checks against known breach databases
- Alert on compromised credentials
- Password change recommendations

### Feature 5: Messaging Security
**WhatsApp/Telegram Detection**:
- Message content analysis
- Link verification
- Sender authentication
- Group risk assessment

## Screen Designs

### 1. Home Screen
```
+--------------------------------------+
|          NEURONS                      |
|          --------------------------    |
|          Threat Scan                 |
+--------------------------------------+
|  [SCAN NOW]  [HISTORY]  [SETTINGS]  |
+--------------------------------------+
|  Recent Threats                      |
|  • Bomb threat - 2h ago             |
|  • Phishing - 4h ago                |
|  • Safe message - 1d ago            |
+--------------------------------------+
```

### 2. Classification Result Screen
```
+--------------------------------------+
|  ✅ SAFE  or  ⚠️ THREAT DETECTED    |
+--------------------------------------+
|  Category: Phishing / Credential Theft|
|  Confidence: 94%                    |
+--------------------------------------+
|  Evidence:                          |
|  • "Verify your KYC immediately"    |
|  • "Update account now"            |
+--------------------------------------+
|  Recommended Action:                |
|  • NEVER share OTP/PIN              |
|  • Report to cybercrime.gov.in      |
+--------------------------------------+
|  [DETAILS]  [BLOCK]  [REPORT]       |
+--------------------------------------+
```

### 3. Deepfake Detection Screen
```
+--------------------------------------+
|  🎤 Listening...                     |
+--------------------------------------+
|  Analyzing audio for deepfake...     |
|  • Voice pattern analysis           |
|  • Frequency pattern check          |
|  • Synthetic voice detection        |
+--------------------------------------+
|  Result: 87% REAL / 13% FAKE        |
+--------------------------------------+
|  [LISTEN AGAIN]  [REPORT]           |
+--------------------------------------+
```

### 4. Settings Screen
```
+--------------------------------------+
|  NEURONS SETTINGS                    |
+--------------------------------------+
|  ✅ Real-time scanning               |
|  ✅ SMS integration                   |
|  ✅ Deepfake detection                |
|  🌍 Language: English                 |
|  🎨 Theme: Apple Light/Dark          |
|  🔔 Notifications: On                |
+--------------------------------------+
```

## Cross-Platform Considerations

### iOS Specific
- Use SF Pro font system
- Follow Apple Human Interface Guidelines
- Integrate with iOS Share Extension
- Push notifications via APNs
- WidgetKit for threat alerts

### Android Specific
- Use Jetpack Compose or XML layouts
- Follow Material Design 3 guidelines
- Integrate with Android Share API
- Firebase Cloud Messaging
- Backward compatibility (API 21+)

### Shared Code
- 90% code sharing between platforms
- Platform-specific modules only where needed
- Single backend API integration
- Shared design system with theme variants

## Security & Privacy

### Data Handling
- All text processed locally when possible
- Backend API calls only for classification
- No raw message storage without user consent
- End-to-end encryption for sensitive data

### Permissions Required
- SMS read/write (optional, for integration)
- Storage access (for file uploads)
- Microphone access (for audio deepfake detection)
- Network state for API calls

## Deployment

### App Store Requirements
- **iOS**: TestFlight beta, App Store review guidelines compliance
- **Android**: Google Play Console, privacy policy required
- **Both**: GDPR/PDPA compliance for user data

### Version Strategy
- Semantic versioning: 1.0.0 (initial release)
- Feature flags for gradual rollout
- A/B testing for UI variants

## Development Roadmap

### Week 1-2: Foundation
- Project setup (React Native + Expo)
- Design system implementation
- Backend API integration tests

### Week 3-4: Core Features
- Threat classification UI
- Basic result display
- Action buttons

### Week 5-6: Advanced Features
- Deepfake detection integration
- Fake app detection
- Settings screen

### Week 7-8: Polish & Release
- Cross-platform testing
- Performance optimization
- App Store submission preparation

## Success Metrics

### KPIs
- Classification accuracy > 95% (matching backend benchmarks)
- Average analysis time < 2 seconds
- User retention > 60% Day 1
- Threat detection rate > 90%

### Testing Requirements
- Unit tests for all components
- Integration tests with backend
- Cross-platform device testing (iOS 15+, Android 10+)
- Accessibility testing (VoiceOver, TalkBack)

---

**Next Steps**: Review this design document, provide feedback on features/UI, and we can begin the development sprint planning.