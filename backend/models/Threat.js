const mongoose = require('mongoose');

const threatSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Threat text is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: [
      'bomb_threats',
      'death_threats',
      'extortion',
      'phishing',
      'financial_fraud',
      'malware',
      'harassment',
      'hoax_misinformation',
      'account_compromise',
      'unknown_threat',
    ],
    required: true,
  },
  severity: {
    type: String,
    enum: ['critical', 'high', 'medium', 'low', 'info'],
    required: true,
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    required: true,
  },
  isCriticalThreat: {
    type: Boolean,
    default: false,
  },
  rawText: {
    type: String,
    trim: true,
  },
  cleanedText: {
    type: String,
    trim: true,
  },
  context: {
    sourceType: {
      type: String,
      enum: ['sms', 'email', 'whatsapp', 'ocr', 'audio'],
      default: 'sms',
    },
    urlFlags: [{
      type: String,
      enum: [
        'suspicious_domain',
        'ip_address_url',
        'credential_harvesting',
        'apk_download',
        'executable_attachment',
        'malicious_file',
        'payment_gateway_spoof',
        'fake_upi_link',
      ],
    }],
    senderMetadata: {
      type: Object,
      default: {},
    },
    extractedTextSource: {
      type: String,
      enum: ['tesseract', 'whisper', 'manual', 'other'],
      default: 'manual',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
});

// Index for frequent queries
threatSchema.index({ category: 1, severity: 1, createdAt: -1 });
threatSchema.index({ 'context.urlFlags': 1 });

const Threat = mongoose.model('Threat', threatSchema);

module.exports = Threat;