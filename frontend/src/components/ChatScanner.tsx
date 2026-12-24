import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView, SegmentedControlIOS } from 'react-native';
import { advancedApi } from '../services/advancedApi';

const platforms = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
];

export const ChatScanner = () => {
  const [messageData, setMessageData] = useState({
    text: '',
    platform: 'whatsapp',
    sender_name: '',
    sender_number: ''
  });
  const [mediaMeta, setMediaMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleScan = async () => {
    if (!messageData.text.trim()) {
      Alert.alert('Error', 'Please enter message text');
      return;
    }

    setLoading(true);
    try {
      const response = await advancedApi.analyzeChat({
        ...messageData,
        media_metadata: mediaMeta
      });
      setResult(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze message');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return '#FF3B30';
      case 'medium': return '#FF9500';
      default: return '#34C759';
    }
  };

  const getActionLabel = (action) => {
    switch (action) {
      case 'BLOCK_AND_REPORT': return '🚫 Block & Report';
      case 'VERIFY_INDEPENDENTLY': return '🔍 Verify Independently';
      default: return '👁️ Monitor';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>💬 Chat Security Scanner</Text>
        <Text style={styles.subtitle}>Analyze WhatsApp/Telegram/SMS for scams</Text>
      </View>

      <View style={styles.inputSection}>
        <View style={styles.platformPicker}>
          <Text style={styles.label}>Platform</Text>
          <View style={styles.segmentContainer}>
            {platforms.map((p) => (
              <TouchableOpacity
                key={p.value}
                style={[
                  styles.segmentButton,
                  messageData.platform === p.value && styles.segmentActive
                ]}
                onPress={() => setMessageData({...messageData, platform: p.value})}
              >
                <Text style={[
                  styles.segmentText,
                  messageData.platform === p.value && styles.segmentTextActive
                ]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.label}>Sender Name (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Contact name"
          value={messageData.sender_name}
          onChangeText={(text) => setMessageData({...messageData, sender_name: text})}
        />

        <Text style={styles.label}>Sender Number/ID (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="+91 98765 43210 or @username"
          value={messageData.sender_number}
          onChangeText={(text) => setMessageData({...messageData, sender_number: text})}
        />

        <Text style={styles.label}>Message Content</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Paste suspicious message here..."
          value={messageData.text}
          onChangeText={(text) => setMessageData({...messageData, text})}
          multiline
          numberOfLines={5}
        />

        <TouchableOpacity style={styles.button} onPress={handleScan} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Analyze Message</Text>}
        </TouchableOpacity>
      </View>

      {result && (
        <View style={[styles.resultCard, { borderTopColor: getSeverityColor(result.severity) }]}>
          <View style={styles.resultHeader}>
            <Text style={[styles.resultTitle, { color: getSeverityColor(result.severity) }]}>
              {result.is_scam ? '⚠️ SCAM / FRAUD DETECTED' : '✅ MESSAGE SAFE'}
            </Text>
            <Text style={styles.confidence}>Confidence: {Math.round(result.confidence * 100)}%</Text>
          </View>

          <View style={styles.categoryRow}>
            <Text style={styles.categoryLabel}>Category:</Text>
            <Text style={styles.categoryValue}>{result.category.replace('_', ' ').toUpperCase()}</Text>
          </View>

          <View style={styles.evidenceSection}>
            <Text style={styles.evidenceTitle}>Risk Factors:</Text>
            {result.evidence && (
              <>
                {result.evidence.text_classification && (
                  <View style={styles.evidenceRow}>
                    <Text style={styles.evidenceBadge}>Text: {result.evidence.text_classification}</Text>
                  </View>
                )}
                {result.evidence.media_risk?.is_suspicious && (
                  <View style={styles.evidenceRow}>
                    <Text style={[styles.evidenceBadge, { backgroundColor: '#FFF3E0' }]}>
                      📎 Media: {result.evidence.media_risk.flags.join(', ')}
                    </Text>
                  </View>
                )}
                {result.evidence.forward_chain_risk && (
                  <View style={styles.evidenceRow}>
                    <Text style={[styles.evidenceBadge, { backgroundColor: '#FFEBEE' }]}>
                      🔗 Forward Chain / Viral Pattern
                    </Text>
                  </View>
                )}
                {result.evidence.social_engineering && (
                  <View style={styles.evidenceRow}>
                    <Text style={[styles.evidenceBadge, { backgroundColor: '#FCE4EC' }]}>
                      🎭 Social Engineering Tactics
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>

          <Text style={styles.explanation}>{result.explanation}</Text>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: getSeverityColor(result.severity) }]}>
            <Text style={styles.actionButtonText}>{getActionLabel(result.recommended_action)}</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7', padding: 16 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '600', color: '#1D1D1F' },
  subtitle: { fontSize: 14, color: '#86868B', marginTop: 4 },
  inputSection: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  label: { fontSize: 14, fontWeight: '500', marginBottom: 8, marginTop: 16, color: '#1D1D1F' },
  input: { borderWidth: 1, borderColor: '#E5E5E7', borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 8, backgroundColor: '#F8F9FA' },
  textArea: { height: 100, textAlignVertical: 'top' },
  platformPicker: { marginTop: 8 },
  segmentContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segmentButton: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F0F0F0', borderWidth: 1, borderColor: '#E0E0E0' },
  segmentActive: { backgroundColor: '#0071E3', borderColor: '#0071E3' },
  segmentText: { fontSize: 13, color: '#1D1D1F' },
  segmentTextActive: { color: '#fff', fontWeight: '600' },
  button: { backgroundColor: '#0071E3', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resultCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 16, borderTopWidth: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  resultTitle: { fontSize: 18, fontWeight: '600' },
  confidence: { fontSize: 12, color: '#86868B' },
  categoryRow: { flexDirection: 'row', marginBottom: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  categoryLabel: { fontSize: 14, color: '#86868B', marginRight: 8 },
  categoryValue: { fontSize: 14, fontWeight: '600', color: '#1D1D1F' },
  evidenceSection: { marginBottom: 16 },
  evidenceTitle: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#1D1D1F' },
  evidenceRow: { marginBottom: 8 },
  evidenceBadge: { fontSize: 11, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#E8F0FE', color: '#1D1D1F' },
  explanation: { fontSize: 13, color: '#1D1D1F', lineHeight: 20, marginBottom: 16 },
  actionButton: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' }
});