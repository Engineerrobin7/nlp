const mongoose = require('mongoose');
const Threat = require('../models/Threat');
const User = require('../models/User');

class PatternLearner {
  constructor() {
    this.learningRate = 0.1; // How quickly patterns are updated
    this.minSamplesForPattern = 5; // Minimum reports to establish pattern
  }

  /**
   * Learn from user-reported threats
   * Users report false negatives/positives after classification
   */
  async learnFromReport(reportData) {
    try {
      const { userId, text, actualCategory, correctSeverity, feedback } = reportData;

      // 1. Update threat history with user correction
      await this.updateUserThreatHistory(userId, {
        text,
        actualCategory,
        correctSeverity,
        source: 'user_report',
      });

      // 2. Extract features from the reported text
      const features = this.extractFeatures(text);

      // 3. Update pattern counts in database
      await this.updatePatternCounts(features, correctSeverity, true);

      // 4. Adjust classifier weights if needed
      await this.maybeAdjustClassifierWeights(features, correctSeverity);

      // 5. Log the learning event
      console.log('🧠 Pattern learned:', {
        userId,
        features,
        correctedCategory: correctSeverity,
        feedback,
      });

      return { success: true, learned: features.length };
    } catch (error) {
      console.error('Pattern learning error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Extract features from text for pattern analysis
   */
  extractFeatures(text) {
    const features = {
      keywords: [],
      urgency: false,
      obfuscation: false,
      language: 'unknown',
      detectedPatterns: [],
    };

    const lowerText = text.toLowerCase();

    // Extract urgency indicators
    const urgencyWords = ['urgent', 'immediately', 'right now', 'asap', 'within 24', 'within 1 hour'];
    features.urgency = urgencyWords.some(word => lowerText.includes(word));

    // Detect obfuscation patterns
    const obfuscationPatterns = [
      /b\s?o\s?m\s?b/i,
      /k\.?y\.?\s?c/i,
      /p\s?@\s?y/i,
      /d\.?e\.?a\.?t\.?h/i,
    ];
    features.obfuscation = obfuscationPatterns.some(pattern => pattern.test(lowerText));

    // Extract keywords (simplified)
    const fraudKeywords = ['upi', 'pin', 'kyc', 'refund', 'bank', 'account', 'password'];
    features.keywords = lowerText
      .split(/\s+/)
      .filter(word => fraudKeywords.includes(word));

    // Detect language hints
    const hinglishWords = ['bhai', 'jana', 'bill', 'bijli', 'power', 'cut'];
    const hindiWords = ['दुर्घटना', 'धमकी', 'धन'];
    if (hinglishWords.some(w => lowerText.includes(w))) features.language = 'hinglish';
    else if (hindiWords.some(w => lowerText.includes(w))) features.language = 'hindi';

    // Detected patterns
    if (features.urgency) features.detectedPatterns.push('urgency');
    if (features.obfuscation) features.detectedPatterns.push('obfuscation');
    if (features.keywords.length > 0) features.detectedPatterns.push('fraud_keywords');

    return features;
  }

  /**
   * Update user's threat report history
   */
  async updateUserThreatHistory(userId, threatData) {
    try {
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found');

      user.threatHistory.push({
        ...threatData,
        reportedAt: new Date(),
        verified: false,
      });

      await user.save();
      return user;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update pattern counts in database
   */
  async updatePatternCounts(features, correctSeverity, isNewReport) {
    try {
      // Find or create pattern document
      // In production: this would update a dedicated Patterns collection
      // For now: aggregate from threat history

      // Key patterns to track
      const patternUpdates = {
        [features.language]: (await this.getPatternCount(features.language) || 0) + 1,
        ['urgency_present']: (await this.getPatternCount('urgency_present') || 0) + (features.urgency ? 1 : 0),
        ['obfuscation_detected']: (await this.getPatternCount('obfuscation_detected') || 0) + (features.obfuscation ? 1 : 0),
      };

      // Update keyword-specific patterns
      if (features.keywords) {
        features.keywords.forEach(keyword => {
          const countKey = `keyword_${keyword}_count`;
          patternUpdates[countKey] = (await this.getPatternCount(countKey) || 0) + 1;
        });
      }

      return patternUpdates;
    } catch (error) {
      console.error('Pattern count update error:', error.message);
      return {};
    }
  }

  /**
   * Get pattern count from database
   */
  async getPatternCount(patternKey) {
    try {
      // This would query a Patterns collection in production
      // For now return mock data based on existing threat history
      const threatCount = await Threat.countDocuments({
        severity: patternKey === 'obfuscation_detected' ? 'high' : 'info',
      });
      return patternCount > 0 ? threatCount : undefined;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Maybe adjust classifier weights based on new patterns
   */
  async maybeAdjustClassifierWeights(features, correctSeverity) {
    // In a production system, this would:
    // 1. Track which categories are frequently misclassified
    // 2. Adjust keyword weights in the rule-based classifier
    // 3. Update the confidence threshold per category
    // 4. Retrain/calibrate the model periodically

    // For now: just log the adjustment opportunity
    const adjustmentNeeded = features.urgency && features.obfuscation;

    if (adjustmentNeeded) {
      console.log('⚙️ Potential classifier weight adjustment needed');
      console.log('   - Urgency + obfuscation detected together');
      console.log('   - May need to increase fraud_fraud category weight');
    }

    return { adjustmentNeeded, wouldAdjust: adjustmentNeeded };
  }

  /**
   * Get learning statistics for monitoring
   */
  async getLearningStats() {
    try {
      const totalReports = await new Promise((resolve) =>
        Threat.countDocuments({}, (err, count) => resolve(count || 0))
      );

      const recentReports = await new Promise((resolve) =>
        Threat.countDocuments(
          { reportedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
          (err, count) => resolve(count || 0)
        )
      );

      return {
        totalUserReports: totalReports,
        reportsLast30Days: recentReports,
        learningActive: true,
        lastLearningSession: new Date().toISOString(),
      };
    } catch (error) {
      return { error: error.message, learningActive: false };
    }
  }
}

module.exports = new PatternLearner();