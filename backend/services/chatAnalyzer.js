const { classifyThreat } = require('./mlClient');

class ChatAnalyzer {
  /**
   * Analyze Chat Messages (WhatsApp, Telegram, etc.)
   */
  async analyzeChat(messageData) {
    const { text, platform, sender_info, media_metadata } = messageData;

    try {
      // 1. Core Threat Classification
      const classification = await classifyThreat(text, { source_type: platform });

      // 2. Media Analysis (if file shared)
      let mediaRisk = { score: 0, is_suspicious: false };
      if (media_metadata) {
        mediaRisk = this.analyzeMedia(media_metadata);
      }

      // 3. Forward Chain Analysis
      const forwardRisk = this.checkForwardChain(text);

      // 4. Social Engineering Detection
      const socialEng = this.detectSocialEngineering(text);

      // 5. Combine Scores
      const finalRisk = Math.max(
        classification.confidence,
        mediaRisk.score,
        forwardRisk,
        socialEng
      );

      return {
        platform,
        category: classification.category_id,
        severity: finalRisk > 0.7 ? 'high' : (finalRisk > 0.4 ? 'medium' : 'low'),
        confidence: finalRisk.toFixed(3),
        is_scam: finalRisk > 0.6,
        evidence: {
          text_classification: classification.category_id,
          media_risk: mediaRisk,
          forward_chain_risk: forwardRisk > 0.5,
          social_engineering: socialEng > 0.5
        },
        explanation: classification.explanation,
        recommended_action: this.getRecommendedAction(finalRisk, classification.category_id)
      };
    } catch (error) {
      console.error('Chat analysis error:', error);
      throw error;
    }
  }

  analyzeMedia(metadata) {
    const { mime_type, size, filename } = metadata;
    let score = 0;
    const flags = [];

    if (['apk', 'exe', 'apk', 'jar'].includes(filename?.split('.').pop())) {
      score = 0.9;
      flags.push('executable_file');
    }
    if (mime_type?.includes('video')) {
      flags.push('video_media');
    }
    if (size > 50 * 1024 * 1024) {
      flags.push('large_file');
    }

    return { score, flags, is_suspicious: score > 0.5 };
  }

  checkForwardChain(text) {
    // Check for "forwarded many times" patterns or social pressure
    let score = 0;
    const lower = text.toLowerCase();
    if (lower.includes('forward') && (lower.includes('10 people') || lower.includes('everyone'))) score = 0.7;
    if (lower.includes('breaking') || lower.includes('urgent')) score = Math.max(score, 0.5);
    return score;
  }

  detectSocialEngineering(text) {
    // Authority, urgency, scarcity tactics
    const lower = text.toLowerCase();
    let score = 0;
    if (/(verify|update|confirm).*(account|kyc|pan|aadhaar)/.test(lower)) score = 0.8;
    if (/(won|lottery|prize|reward).*(click|claim|send)/.test(lower)) score = 0.9;
    if (/(bank|govt|police|income tax).*(urgent|immediate|action required)/.test(lower)) score = 0.8;
    return score;
  }

  getRecommendedAction(risk, category) {
    if (risk > 0.7) return 'BLOCK_AND_REPORT';
    if (risk > 0.4) return 'VERIFY_INDEPENDENTLY';
    return 'MONITOR';
  }
}

module.exports = new ChatAnalyzer();