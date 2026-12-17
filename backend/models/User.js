const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please fill a valid email address'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
  },
  name: {
    type: String,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  lastLogin: Date,
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light',
    },
    notifications: {
      type: Boolean,
      default: true,
    },
    scanning: {
      type: Boolean,
      default: true,
    },
  },
  threatHistory: [{
    text: String,
    category: String,
    severity: String,
    confidence: Number,
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  settings: {
    backendType: {
      type: String,
      enum: ['rule_based', 'zero_shot', 'auto'],
      default: 'auto',
    },
    confidenceThreshold: {
      type: Number,
      default: 0.35,
      min: 0,
      max: 1,
    },
    urlFlagsEnabled: {
      type: Boolean,
      default: true,
    },
    obfuscationDetection: {
      type: Boolean,
      default: true,
    },
    urgencyDetection: {
      type: Boolean,
      default: true,
    },
  },
});

// Method to record a new threat analysis
userSchema.methods.recordThreatAnalysis = async function(category, severity, confidence, text) {
  this.threatHistory.push({
    text,
    category,
    severity,
    confidence,
  });
  await this.save();
  return this;
};

// Method to get threat statistics
userSchema.methods.getThreatStats = function() {
  const total = this.threatHistory.length;
  if (total === 0) return { total, critical: 0, high: 0, medium: 0, low: 0 };

  const stats = {
    total,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  this.threatHistory.forEach((threat) => {
    if (threat.severity in stats) {
      stats[threat.severity]++;
    }
  });

  return stats;
};

module.exports = mongoose.model('User', userSchema);