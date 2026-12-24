const { db } = require('../db/mysql');
const { v4: uuidv4 } = require('uuid');

class PatternLearner {
  constructor() {
    this.learningRate = 0.1;
    this.minSamplesForPattern = 5;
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
      console.log('Pattern learned:', {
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
      const user = await db.findUserById(userId);
      if (!user) throw new Error('User not found');

      // Store in threats table as a learning record
      await db.createThreat({
        user_id: userId,
        category: threatData.actualCategory || 'unknown_threat',
        severity: threatData.correctSeverity || 'info',
        confidence: 1.0, // User report is 100% confident
        raw_text: threatData.text,
        metadata: {
          ...threatData,
          source: 'user_report',
          is_user_report: true,
          reported_at: new Date(),
        },
      });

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
      // Key patterns to track - stored as threats with metadata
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
      // Query MySQL for pattern counts
      // We can use the threats table to get counts based on metadata
      if (patternKey.startsWith('keyword_')) {
        const keyword = patternKey.replace('keyword_', '').replace('_count', '');
        const [rows] = await db.query(
          `SELECT COUNT(*) as count FROM threats
           WHERE JSON_EXTRACT(metadata, '$.keywords') LIKE ?`,
          [`%${keyword}%`]
        );
        return rows[0].count;
      }

      if (patternKey === 'urgency_present') {
        const [rows] = await db.query(
          `SELECT COUNT(*) as count FROM threats
           WHERE JSON_EXTRACT(metadata, '$.urgency') = true`
        );
        return rows[0].count;
      }

      if (patternKey === 'obfuscation_detected') {
        const [rows] = await db.query(
          `SELECT COUNT(*) as count FROM threats
           WHERE JSON_EXTRACT(metadata, '$.obfuscation') = true`
        );
        return rows[0].count;
      }

      if (['hinglish', 'hindi', 'english', 'unknown'].includes(patternKey)) {
        const [rows] = await db.query(
          `SELECT COUNT(*) as count FROM threats
           WHERE JSON_EXTRACT(metadata, '$.language') = ?`,
          [patternKey]
        );
        return rows[0].count;
      }

      return 0;
    } catch (error) {
      console.error('Get pattern count error:', error.message);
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
      console.log('Potential classifier weight adjustment needed');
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
      const [totalResult] = await db.query('SELECT COUNT(*) as count FROM threats');
      const totalReports = totalResult[0]?.count || 0;

      const [recentResult] = await db.query(
        `SELECT COUNT(*) as count FROM threats
         WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
      );
      const recentReports = recentResult[0]?.count || 0;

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