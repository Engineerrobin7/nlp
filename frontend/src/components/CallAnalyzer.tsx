import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert } from 'react-native';
import axios from 'axios';

interface CallAnalysisResult {
  threat_level: 'info' | 'medium' | 'high' | 'critical';
  category: string;
  severity: 'info' | 'medium' | 'high' | 'critical';
  confidence: string;
  is_critical_threat: boolean;
  has_synthetic_voice: boolean;
  evidence: string[];
  recommended_action: 'monitor' | 'warn' | 'block' | 'emergency_services';
  transcription: string;
  analysis_timestamp: string;
  backend_used: string;
}

interface CallContext {
  callerId?: string;
  calledNumber?: string;
  source_type?: 'phone' | 'voice' | 'sms';
  duration?: number;
}

export const CallAnalyzerComponent: React.FC<{
  onAnalysisComplete: (result: CallAnalysisResult) => void;
}> = ({ onAnalysisComplete }) => {
  const [isListening, setIsListening] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<CallAnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<Blob | null>(null);

  const handleStartAnalysis = async () => {
    if (!recordedAudio) {
      Alert.alert('No Audio', 'Please record audio first');
      return;
    }

    setIsProcessing(true);
    setIsListening(false);

    try {
      const formData = new FormData();
      formData.append('audioData', recordedAudio, 'call_audio.webm');
      formData.append('context', JSON.stringify({
        source_type: 'audio',
        duration: 10, // seconds
      }));

      const API_BASE = __DEV__ ? 'http://10.0.2.2:5002/api/v1' : 'https://your-production-api.com/api/v1';

      const response = await axios.post(
        `${API_BASE}/calls/analyze`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progress) => {
            console.log(`Upload progress: ${progress.loaded} / ${progress.total}`);
          },
        }
      );

      const result: CallAnalysisResult = response.data.data;
      setAnalysisResult(result);
      onAnalysisComplete(result);
    } catch (error) {
      console.error('Analysis failed:', error);
      Alert.alert('Analysis Error', error.message || 'Failed to analyze call');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlayTranscription = () => {
    if (analysisResult?.transcription) {
      Alert.alert('Transcription', analysisResult.transcription);
    }
  };

  const renderRiskLevel = () => {
    if (!analysisResult) return null;

    const colors = {
      critical: '#FF3B30',
      high: '#FF9500',
      medium: '#5856D6',
      info: '#86868B',
    };

    const labels = {
      critical: 'CRITICAL',
      high: 'HIGH',
      medium: 'MEDIUM',
      info: 'LOW',
    };

    return (
      <View style={styles.riskChip}>
        <Text style={[{ color: colors[analysisResult.severity] }, styles.riskLabel]}>
          {labels[analysisResult.severity]}
        </Text>
      </View>
    );
  };

  const renderEvidence = () => {
    if (!analysisResult?.evidence?.length) return null;

    return (
      <View style={styles.evidenceContainer}>
        {analysisResult.evidence.map((evidence, index) => (
          <View key={index} style={styles.evidenceItem}>
            <Text style={styles.evidenceText}>•</Text>
            <Text style={styles.evidenceDetail}>{evidence}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderActionButton = () => {
    if (!analysisResult) return null;

    const actionMap: Record<string, { label: string; variant: 'primary' | 'danger' | 'secondary' }> = {
      block: { label: 'Block Number', variant: 'danger' },
      warn: { label: 'Warn User', variant: 'warning' },
      monitor: { label: 'Monitor', variant: 'secondary' },
      emergency_services: { label: 'Call 112', variant: 'danger' },
    };

    const action = actionMap[analysisResult.recommended_action] || actionMap.monitor;

    return (
      <TouchableOpacity
        style={[
          styles.actionButton,
          {
            backgroundColor: variants[action.variant as keyof typeof variants],
            color: action.variant === 'danger' ? '#FFFFFF' : undefined,
          },
        ]}
        onPress={() => {
          console.log(`Action: ${action.label} for ${analysisResult.severity}`);
        }}
      >
        <Text style={styles.actionText}>{action.label}</Text>
      </TouchableOpacity>
    );
  };

  const variants: Record<string, string> = {
    primary: '#0071E3',
    secondary: '#FFFFFF',
    danger: '#FF3B30',
    warning: '#FF9500',
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Call Analysis</Text>
        <Text style={styles.subtitle}>AI-powered fraud detection</Text>
      </View>

      {/* Status Indicator */}
      <View style={[
        styles.statusContainer,
        { backgroundColor: isListening ? '#FF3B30' : '#4CAF50' },
      ]}>
        <Text style={styles.statusText}>
          {isListening ? '🎤 Listening...' : '📊 Analyze Call'}
        </Text>
      </View>

      {/* Results Section */}
      {analysisResult && (
        <View style={styles.resultsSection}>
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>{
              analysisResult.is_critical_threat ? '⚠️ CRITICAL THREAT' : '✅ SAFE CALL'
            }</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Threat Level:</Text>
              <Text style={styles.detailValue}>{analysisResult.threat_level.toUpperCase()}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category:</Text>
              <Text style={styles.detailValue}>{analysisResult.category}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Confidence:</Text>
              <Text style={styles.detailValue}>
                {analysisResult.confidence} ({analysisResult.severity})
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Synthetic Voice:</Text>
              <Text style={styles.detailValue}>
                {analysisResult.has_synthetic_voice ? 'Yes' : 'No'}
              </Text>
            </View>

            <View style={styles.evidenceSection}>
              <Text style={styles.evidenceLabel}>Evidence:</Text>
              <Text style={styles.evidenceText}>
                {analysisResult.evidence.join(' • ')}
              </Text>
            </View>

            <View style={styles.actionSection}>
              <Text style={styles.actionLabel}>Recommended Action:</Text>
              <Text style={styles.actionValue}>
                {analysisResult.recommended_action.replace('_', ' ').toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Recording Section (simulated) */}
      {!analysisResult && !isProcessing && (
        <View style={styles.recordingSection}>
          <Text style={styles.recordingText}>Record call audio to analyze</Text>
          <TouchableOpacity
            style={styles.recordButton}
            onPress={() => {
              // In production: start audio recording
              Alert.alert('Recording', 'Start recording call audio (iOS/Android)');
            }}
          >
            <Text style={styles.recordButtonText}>Record Audio</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Processing Indicator */}
      {isProcessing && (
        <View style={styles.processingSection}>
          <Text>Analyzing call audio for fraud patterns...</Text>
          <Text style={styles.spinnerAria}>Processing...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1D1D1F',
  },
  subtitle: {
    fontSize: 14,
    color: '#86868B',
    marginTop: 4,
  },
  statusContainer: {
    padding: 12,
    margin: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  resultsSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: '#1D1D1F',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#86868B',
  },
  detailValue: {
    fontSize: 16,
    color: '#1D1D1F',
    fontWeight: '500',
  },
  evidenceSection: {
    margin: 16 0,
  },
  evidenceLabel: {
    fontSize: 12,
    color: '#86868B',
    marginBottom: 8,
  },
  evidenceText: {
    fontSize: 14,
    color: '#1D1D1F',
  },
  actionSection: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  actionLabel: {
    fontSize: 12,
    color: '#86868B',
    marginRight: 8,
  },
  actionValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0071E3',
  },
  recordingSection: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  recordingText: {
    fontSize: 16,
    color: '#86868B',
    marginBottom: 16,
  },
  recordButton: {
    backgroundColor: '#0071E3',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  recordButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  processingSection: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  spinnerAria: {
    marginLeft: 8,
    fontSize: 12,
    color: '#86868B',
  },
});