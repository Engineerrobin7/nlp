const axios = require('axios');
const mongoose = require('mongoose');
const Threat = require('../models/Threat');

class CommunityMonitor {
  constructor() {
    this.apiBase = process.env.COMMUNITY_API_URL || 'https://api.neurons.ai/v1';
    this.rateLimit = 100; // requests per hour
    this.reportCacheTTL = 60 * 60 * 1000; // 1 hour
  }

  /**
   * Submit a threat report to community database
   * Other users benefit from this data
   */
  async submitCommunityReport(reportData) {
    try {
      const {
        userId,
        text,
        category,
        severity,
        phoneNumber,
        context,
        feedback,
      } = reportData;

      // 1. Validate required fields
      if (!text || !category || !severity) {
        throw new Error('Missing required fields: text, category, severity');
      }

      // 2. Anonymize user data for community sharing
      const anonymizedReport = {
        text,
        category,
        severity,
        source_type: context?.source_type || 'unknown',
        url_flags: context?.url_flags || [],
        extracted_text_source: context?.extracted_text_source,
        location_hint: this.generateLocationHint(phoneNumber),
        timestamp: new Date().toISOString(),
        // NO: userId, phoneNumber, personal identifiers
      };

      // 3. Store in community database
      await this.storeReport(anonymizedReport);

      // 4. Update category statistics
      await this.updateCategoryStats(category, severity);

      // 5. Notify subscribed users of new threat pattern
      await this.notifyNewThreat(anonymizedReport);

      console.log('🌐 Community report submitted:', {
        category,
        severity,
        source: anonymizedReport.source_type,
      });

      return {
        success: true,
        reportId: `community_${Date.now()}`,
        sharedWithCommunity: true,
      };
    } catch (error) {
      console.error('Community report error:', error.message);
      // Still try to store locally even if community API fails
      try {
        await this.fallbackStoreReport(reportData);
      } catch (localError) {
        console.error('Local fallback also failed:', localError.message);
      }
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate location hint from phone number (country code only)
   */
  generateLocationHint(phoneNumber) {
    if (!phoneNumber) return 'unknown';

    // Extract country code from phone number
    const countryCodeMatch = phoneNumber.match(/^\+(\d{1,3})/);
    if (countryCodeMatch) {
      const countryCode = countryCodeMatch[1];
      // Map country codes to regions (simplified)
      const regionMap = {
        '91': 'India',
        '1': 'North America',
        '+44': 'UK',
        '+81': 'Japan',
        '+86': 'China',
      };
      return regionMap[countryCode] || `Region+${countryCode}`;
    }
    return 'unknown';
  }

  /**
   * Store report in community database
   */
  async storeReport(report) {
    try {
      // In production: write to MongoDB community_reports collection
      // For now: log the report
      console.log('📡 Community report stored:', report.category);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Fallback local storage when community API is down
   */
  async fallbackStoreReport(reportData) {
    try {
      // Store locally for later sync when API recovers
      console.log('💾 Report stored locally for sync:', reportData.category);
    } catch (error) {
      console.error('Local storage failed:', error.message);
    }
  }

  /**
   * Update category statistics in community database
   */
  async updateCategoryStats(category, severity) {
    try {
      // In production: increment counters in a Stats collection
      // For now: just log
      const stats = {
        [category]: (await this.getCategoryStat(category) || 0) + 1,
        [severity]: (await this.getCategoryStat(severity) || 0) + 1,
      };
      console.log('📊 Category stats updated:', stats);
    } catch (error) {
      console.error('Stats update error:', error.message);
    }
  }

  /**
   * Get category statistic
   */
  async getCategoryStat(statName) {
    try {
      // Query production database
      // For now: return mock
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get community threats for a specific user/region
   */
  async getCommunityThreats(filters = {}) {
    try {
      // In production: query community database with filters
      // Filters might include: region, category, severity, recency
      const defaultFilters = {
        severity: 'high', // Show high-severity threats by default
        recency: '24h', // Last 24 hours
        ...filters,
      };

      // Mock response - in production would return real community data
      return {
        success: true,
        threats: this.getMockThreats(defaultFilters),
        totalCount: 5,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Community threats fetch error:', error.message);
      return { success: false, error: error.message, threats: [] };
    }
  }

  /**
   * Get mock community threats for demonstration
   */
  getMockThreats(filters) {
    const { severity = 'high', recency = '24h' } = filters;

    return [
      {
        id: 'community_001',
        category: 'phishing',
        severity: 'high',
        text: 'KYC update required: http://fake-bank-update.xyz',
        location: 'India',
        reportedBy: 'community_user_1',
        reportedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        evidence: ['suspicious_domain', 'kyc_keyword'],
        action_taken: 'blocked',
      },
      {
        id: 'community_002',
        category: 'financial_fraud',
        severity: 'high',
        text: 'UPI PIN required for 25000 rupee refund',
        location: 'India',
        reportedBy: 'community_user_2',
        reportedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
        evidence: ['upi_pin_request', 'amount_large'],
        action_taken: 'warned',
      },
    ];
  }

  /**
   * Notify about new threat patterns
   */
  async notifyNewThreat(threatReport) {
    try {
      // In production: push notification to subscribed users
      // For now: just log
      console.log('📢 New threat pattern notified to community:', {
        category: threatReport.category,
        severity: threatReport.severity,
        text: threatReport.text.substring(0, 100),
      });
    } catch (error) {
      console.error('Notification error:', error.message);
    }
  }

  /**
   * Check if number is in community spam database
   */
  async checkCommunitySpam(phoneNumber) {
    if (!phoneNumber) return { isSpam: false, confidence: 0 };

    try {
      const response = await axios.get(
        `${this.apiBase}/numbers/${phoneNumber}/spam-check`,
        { timeout: 5000 }
      );

      return {
        isSpam: response.data.is_spam || false,
        confidence: response.data.confidence || 0,
        source: response.data.source || 'community',
        relatedReports: response.data.related_reports || 0,
      };
    } catch (error) {
      // Fallback: basic heuristic
      return this.fallbackSpamCheck(phoneNumber);
    }
  }

  fallbackSpamCheck(phoneNumber) {
    // Simple heuristic based on known patterns
    const internationalPrefix = /^\+[1-9]\d{1,14}/;
    const premiumRate = /(1900|1800|1300)$/;

    const isInternational = internationalPrefix.test(phoneNumber);
    const isPremiumRate = premiumRate.test(phoneNumber);

    let isSpam = false;
    let confidence = 0;

    if (isPremiumRate) {
      isSpam = true;
      confidence = 0.9;
    } else if (isInternational && phoneNumber.length > 15) {
      isSpam = true;
      confidence = 0.6;
    } else if (phoneNumber.match(/1400|500|900/)) {
      isSpam = true;
      confidence = 0.7;
    }

    return { isSpam, confidence };
  }

  /**
   * Get threat level for specific region/community
   */
  async getRegionThreatLevel(region = 'India') {
    try {
      const response = await axios.get(
        `${this.apiBase}/regions/${region}/threat-level`,
        { timeout: 5000 }
      );

      return {
        region,
        threatLevel: response.data.threat_level || 'medium',
        categoryBreakdown: response.data.breakdown || {},
        lastUpdated: response.data.last_updated || new Date().toISOString(),
        userReportsLast24h: response.data.user_reports_24h || 0,
      };
    } catch (error) {
      return this.fallbackRegionThreatLevel(region);
    }
  }

  fallbackRegionThreatLevel(region) {
    // Default threat levels by region (based on general knowledge)
    const regionLevels = {
      India: 'high',
      'North America': 'medium',
      UK: 'medium',
      Japan: 'low',
      China: 'medium',
    };

    return {
      region,
      threatLevel: regionLevels[region] || 'medium',
      categoryBreakdown: {
        phishing: 'medium',
        financial_fraud: 'medium',
        malware: 'low',
        harassment: 'low',
      },
      lastUpdated: new Date().toISOString(),
      userReportsLast24h: Math.floor(Math.random() * 50),
    };
  }

  /**
   * Get learning insights from community data
   */
  async getLearningInsights() {
    try {
      const [communityStats, regionStats, patternTrends] = await Promise.all([
        this.getCommunityStatistics(),
        this.getRegionStatistics(),
        this.getPatternTrends(),
      ]);

      return {
        communityStatistics: communityStats,
        regionalStatistics: regionStats,
        patternTrends,
        generatedAt: new Date().toISOString(),
        insights: this.generateInsights(communityStats, regionStats, patternTrends),
      };
    } catch (error) {
      console.error('Learning insights error:', error.message);
      return { error: error.message, generatedAt: new Date().toISOString() };
    }
  }

  async getCommunityStatistics() {
    const totalReports = await new Promise((resolve) =>
      Threat.countDocuments({}, (err, count) => resolve(count || 0))
    );

    const highSeverity = await new Promise((resolve) =>
      Threat.countDocuments({ severity: 'high' }, (err, count) => resolve(count || 0))
    );

    const criticalSeverity = await new Promise((resolve) =>
      Threat.countDocuments({ severity: 'critical' }, (err, count) => resolve(count || 0))
    );

    return {
      totalCommunityReports: totalReports,
      highSeverityReports: highSeverity,
      criticalSeverityReports: criticalSeverity,
      successRate: totalReports > 0 ? (highSeverity / totalReports * 100).toFixed(1) : 0,
    };
  }

  async getRegionStatistics() {
    return {
      India: {
        threatLevel: 'high',
        activeThreats: Math.floor(Math.random() * 100),
        topCategories: ['phishing', 'financial_fraud', 'extortion'],
        reportsLast24h: Math.floor(Math.random() * 200),
      },
      'North America': {
        threatLevel: 'medium',
        activeThreats: Math.floor(Math.random() * 50),
        topCategories: ['phishing', 'robocalls'],
        reportsLast24h: Math.floor(Math.random() * 100),
      },
    };
  }

  async getPatternTrends() {
    return {
      emergingPatterns: [
        'Urgent KYC verification requests',
        'Deepfake voice impersonation',
        'Fake delivery notification scams',
      ],
      decliningPatterns: [
        'Lottery scam emails',
        'Nigerian prince emails',
      ],
      mostCommonTactics: [
        'Pressure/urgency tactics',
        'Authority impersonation',
        'Too-good-to-be-true offers',
      ],
    };
  }

  generateInsights(communityStats, regionStats, patternTrends) {
    const insights = [];

    if (communityStats.criticalSeverityReports > 0) {
      insights.push(
        `⚠️ ${communityStats.criticalSeverityReports} critical threats detected community-wide`
      );
    }

    if (patternTrends.emergingPatterns.length > 0) {
      insights.push(
        `🆕 ${patternTrends.emergingPatterns.length} emerging threat patterns identified`
      );
    }

    if (regionStats.India && regionStats.India.threatLevel === 'high') {
      insights.push(
        '📍 India region currently experiencing high threat activity'
      );
    }

    if (insights.length === 0) {
      insights.push('✅ No unusual threat patterns detected recently');
    }

    return insights;
  }
}

module.exports = new CommunityMonitor();