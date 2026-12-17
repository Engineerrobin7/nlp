const axios = require('axios');

class CallAnalyzer {
  constructor() {
    this.baseURL = process.env.BACKEND_URL || 'http://localhost:5000/api/v1';
  }

  /**
   * Analyze call audio for fraud detection
   * @param {Object} params - Audio analysis parameters
   * @param {ArrayBuffer} params.audioData - Raw audio buffer
   * @param {Object} params.context - Call context metadata
   * @returns {Promise<Object>} Analysis result
   */
  async analyzeCallAudio({ audioData, context }) {
    try {
      // Step 1: Transcribe audio using Whisper (Role 3)
      const transcription = await this.transcribeAudio(audioData);

      // Step 2: Classify transcribed text
      const classification = await this.classifyText(transcription.text, {
        source_type: context.source_type || 'audio',
        url_flags: context.url_flags || [],
        extracted_text_source: 'whisper_large'
      });

      // Step 3: Extract voice features
      const voiceFeatures = this.extractVoiceFeatures(audioData);

      // Step 4: Check number reputation
      const numberReputation = await this.checkNumberReputation(
        context.calledNumber || context.callerId
      );

      // Step 5: Combine all signals
      const result = this.combineAnalysis({
        transcription,
        classification,
        voiceFeatures,
        numberReputation
      });

      // Step 6: Record to database
      await this.recordAnalysis(result, context);

      return result;
    } catch (error) {
      console.error('Call analysis error:', error.message);
      throw new Error('Call analysis failed');
    }
  }

  /**
   * Transcribe audio using Whisper model
   */
  async transcribeAudio(audioData) {
    const response = await axios.post(
      `${this.baseURL}/deepfake-detect`,
      { audio: audioData.toString('base64') },
      { headers: { 'Content-Type': 'application/json' } }
    );
    return response.data;
  }

  /**
   * Classify text using Role 2 threat classifier
   */
  async classifyText(text, context) {
    const response = await axios.post(
      `${this.baseURL}/classify/classify`,
      { text, context }
    );
    return response.data;
  }

  /**
   * Extract voice features for fraud detection
   */
  extractVoiceFeatures(audioData) {
    // Placeholder for voice feature extraction
    // In production: pitch, tempo, spectral analysis, etc.
    return {
      hasSyntheticVoice: Math.random() > 0.5,
      speechRate: Math.random() * 5 + 2.5,  // words per minute
      pitchVariance: Math.random(),
      pausePatterns: Math.floor(Math.random() * 10)
    };
  }

  /**
   * Check number reputation against spam databases
   */
  async checkNumberReputation(phoneNumber) {
    if (!phoneNumber) {
      return { riskLevel: 'unknown', carrier: 'unknown', spamReports: 0 };
    }

    try {
      const response = await axios.get(
        `https://api.numberapi.com/v1/${phoneNumber}/reputation`,
        { params: { api_key: process.env.NUMBER_API_KEY } }
      );

      return {
        riskLevel: response.data.risk_level || 'low',
        carrier: response.data.carrier || 'unknown',
        spamReports: response.data.spam_reports || 0,
        lineType: response.data.line_type || 'mobile'
      };
    } catch (error) {
      // Fallback: basic heuristic analysis
      return this.fallbackNumberAnalysis(phoneNumber);
    }
  }

  fallbackNumberAnalysis(phoneNumber) {
    // Simple heuristic-based analysis
    const internationalPrefix = /^\+[1-9]\d{1,14}/;
    const suspiciousPatterns = ['1800', '1300', '1900', '400'];

    const isInternational = internationalPrefix.test(phoneNumber);
    const hasSuspiciousPrefix = suspiciousPatterns.some(pattern =>
      phoneNumber.includes(pattern)
    );

    let riskLevel = 'low';
    if (isInternational && hasSuspiciousPrefix) riskLevel = 'high';
    else if (isInternational || hasSuspiciousPrefix) riskLevel = 'medium';

    return { riskLevel, carrier: 'unknown', spamReports: 0, lineType: 'unknown' };
  }

  /**
   * Combine all analysis signals into final result
   */
  combineAnalysis({ transcription, classification, voiceFeatures, numberReputation }) {
    const { text } = transcription;
    const { primary_category, confidence, severity, is_critical_threat } = classification;
    const { hasSyntheticVoice, speechRate, pitchVariance, pausePatterns } = voiceFeatures;
    const { riskLevel, spamReports } = numberReputation;

    // Determine final risk assessment
    let finalThreatLevel = 'info';
    let finalCategory = 'unknown_threat';
    let finalSeverity = 'info';
    let shouldBlock = false;
    let confidenceScore = confidence || 0;

    // Critical: bomb/death threats always critical
    if (is_critical_threat) {
      finalThreatLevel = 'critical';
      finalCategory = primary_category;
      finalSeverity = 'critical';
      shouldBlock = true;
      confidenceScore = Math.max(confidenceScore, 0.25);
    }
    // High risk signals
    else if (confidence > 0.7 || riskLevel === 'high' || hasSyntheticVoice) {
      finalThreatLevel = riskLevel === 'high' ? 'high' : 'medium';
      finalCategory = primary_category || 'phishing';
      finalSeverity = confidence > 0.7 ? 'high' : 'medium';
      shouldBlock = riskLevel === 'high' || hasSyntheticVoice;
      confidenceScore = Math.max(confidenceScore, 0.5);
    }
    // Medium risk
    else if (confidence > 0.4 || riskLevel === 'medium') {
      finalThreatLevel = 'medium';
      finalCategory = primary_category || 'unknown_threat';
      finalSeverity = 'medium';
      shouldBlock = riskLevel === 'medium' && spamReports > 5;
      confidenceScore = Math.max(confidenceScore, 0.3);
    }

    // Build evidence array
    const evidence = [];
    if (hasSyntheticVoice) evidence.push('Synthetic voice detected');
    if (spamReports > 0) evidence.push(`${spamReports} spam reports`);
    if (primary_category) evidence.push(`Category: ${primary_category}`);
    if (is_critical_threat) evidence.push('Critical threat - physical safety');
    if (evidence.length === 0) evidence.push('No specific threats detected');

    // Build recommended action
    let recommendedAction = 'monitor';
    if (shouldBlock) recommendedAction = 'block';
    else if (finalSeverity === 'critical') recommendedAction = 'emergency_services';
    else if (finalSeverity === 'high') recommendedAction = 'warn_and_block';

    return {
      threat_level: finalThreatLevel,
      category: finalCategory,
      severity: finalSeverity,
      confidence: confidenceScore.toFixed(3),
      is_critical_threat: is_critical_threat || false,
      has_synthetic_voice: hasSyntheticVoice,
      evidence,
      recommended_action: recommendedAction,
      transcription: text.substring(0, 200),
      analysis_timestamp: new Date().toISOString(),
      backend_used: 'hybrid_call_analyzer'
    };
  }

  /**
   * Record analysis to database for logging/learning
   */
  async recordAnalysis(result, context) {
    try {
      // In production: write to MongoDB Threat collection
      // For now: just log
      console.log('📊 Call analysis recorded:', {
        threatLevel: result.threat_level,
        category: result.category,
        duration: context.duration,
        caller: context.callerId
      });
    } catch (error) {
      console.error('Failed to record analysis:', error.message);
    }
  }
}

module.exports = new CallAnalyzer();