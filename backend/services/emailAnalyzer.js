const { classifyThreat } = require('./mlClient');

class EmailAnalyzer {
  /**
   * Analyze an email for phishing and fraud
   */
  async analyzeEmail(emailData) {
    const { subject, body, sender, headers } = emailData;

    try {
      // 1. Analyze Body with Role 2 Classifier
      const bodyAnalysis = await this.classifyBody(body);

      // 2. Analyze Sender Reputation
      const senderRisk = this.checkSenderReputation(sender);

      // 3. Header Analysis (SPF/DKIM/DMARC simulation)
      const headerSecurity = this.analyzeHeaders(headers);

      // 4. Link Analysis in Body
      const linkRisks = this.extractAndAnalyzeLinks(body);

      // 5. Calculate Final Risk Score
      return this.generateFinalReport({
        subject,
        bodyAnalysis,
        senderRisk,
        headerSecurity,
        linkRisks
      });
    } catch (error) {
      console.error('Email analysis error:', error);
      throw error;
    }
  }

  async classifyBody(body) {
    // Calling the ML server via HTTP
    return await classifyThreat(body, { source_type: 'email' });
  }

  checkSenderReputation(sender) {
    if (!sender) return { score: 0, flags: [] };

    const flags = [];
    let score = 0;

    // Check for common phishing patterns
    if (sender.includes('noreply') || sender.includes('support')) score += 0.2;
    if (sender.match(/\.(xyz|info|top|biz|online)$/)) {
        flags.push('suspicious_tld');
        score += 0.4;
    }
    if (sender.includes('bank') && !sender.includes('.com')) {
        flags.push('bank_impersonation');
        score += 0.5;
    }

    return { score: Math.min(score, 1.0), flags };
  }

  analyzeHeaders(headers = {}) {
    return {
      spf: headers.spf || 'pass',
      dkim: headers.dkim || 'pass',
      dmarc: headers.dmarc || 'pass',
      is_authenticated: (headers.spf === 'pass' && headers.dkim === 'pass')
    };
  }

  extractAndAnalyzeLinks(body) {
    const urlPattern = /(https?:\/\/[^\s]+)/g;
    const urls = body.match(urlPattern) || [];
    const risks = [];

    urls.forEach(url => {
      if (url.includes('bit.ly') || url.includes('tinyurl')) risks.push('shortened_url');
      if (url.includes('@')) risks.push('credential_harvesting_attempt');
      if (url.match(/ip-address|127\.0\.0/)) risks.push('ip_based_url');
    });

    return risks;
  }

  generateFinalReport({ subject, bodyAnalysis, senderRisk, headerSecurity, linkRisks }) {
    const totalConfidence = (bodyAnalysis.confidence * 0.6) + (senderRisk.score * 0.4);

    return {
      category: bodyAnalysis.category_id,
      severity: bodyAnalysis.severity,
      confidence: totalConfidence.toFixed(3),
      is_phishing: bodyAnalysis.category_id === 'phishing' || senderRisk.score > 0.6,
      evidence: [
        ...bodyAnalysis.evidence.trigger_words,
        ...senderRisk.flags,
        ...linkRisks
      ],
      authentication_status: headerSecurity,
      recommended_action: bodyAnalysis.recommended_action,
      explanation: `Email analyzed: ${bodyAnalysis.explanation} Sender risk: ${senderRisk.score > 0.5 ? 'High' : 'Low'}.`
    };
  }
}

module.exports = new EmailAnalyzer();