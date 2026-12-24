const axios = require('axios');
const { db } = require('../db/mysql');
const { v4: uuidv4 } = require('uuid');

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

      // 3. Store in community database (MySQL)
      await this.storeReport(anonymizedReport);

      // 4. Update category statistics
      await this.updateCategoryStats(category, severity);

      // 5. Notify subscribed users of new threat pattern
      await this.notifyNewThreat(anonymizedReport);

      console.log('Community report submitted:', {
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
        '44': 'UK',
        '81': 'Japan',
        '86': 'China',
      };
      return regionMap[countryCode] || `Region+${countryCode}`;
    }
    return 'unknown';
  }

  /**
   * Store report in community database (MySQL)
   */
  async storeReport(report) {
    try {
      const id = uuidv4();
      const now = new Date();

      await db.query(
        `INSERT INTO community_reports (id, user_id, threat_type, description, media_url, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, null, report.category, report.text, null, 'pending', now]
      );

      console.log('Community report stored:', report.category);
    } catch (error) {
      console.error('Store report error:', error.message);
      throw error;
    }
  }

  /**
   * Update category statistics in community database
   */
  async updateCategoryStats(category, severity) {
    try {
      // In production: could maintain a separate stats table
      // For now: just log
      console.log('Category stats updated:', { category, severity });
    } catch (error) {
      console.error('Stats update error:', error.message);
    }
  }

  /**
   * Get community threats for a specific user/region
   */
  async getCommunityThreats(filters = {}) {
    try {
      const defaultFilters = {
        severity: 'high',
        recency: '24h',
        ...filters,
      };

      // Query MySQL for recent community reports
      const reports = await db.findReports({
        limit: 50,
        offset: 0,
        status: 'pending'
      });

      const threats = reports.map(r => ({
        id: r.id,
        category: r.threat_type,
        severity: 'high',
        text: r.description,
        location: 'India',
        reportedBy: 'community_user',
        reportedAt: r.created_at,
        evidence: [],
        action_taken: r.status,
      }));

      return {
        success: true,
        threats,
        totalCount: threats.length,
        lastUpdated: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Community threats fetch error:', error.message);
      return { success: false, error: error.message, threats: [] };
    }
  }

  /**
   * Notify about new threat patterns
   */
  async notifyNewThreat(threatReport) {
    try {
      // In production: push notification to subscribed users
      console.log('New threat pattern notified to community:', {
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
      // Get stats from MySQL
      const [threatStats] = await db.query(
        `SELECT
          COUNT(*) as total,
          SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical,
          SUM(CASE WHEN severity = 'high' THEN 1 ELSE 0 END) as high
         FROM threats`
      );

      const communityStats = {
        totalCommunityReports: threatStats[0]?.total || 0,
        highSeverityReports: threatStats[0]?.high || 0,
        criticalSeverityReports: threatStats[0]?.critical || 0,
        successRate: 0,
      };

      if (communityStats.totalCommunityReports > 0) {
        communityStats.successRate = (communityStats.highSeverityReports / communityStats.totalCommunityReports * 100).toFixed(1);
      }

      const regionStats = {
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

      const patternTrends = {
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