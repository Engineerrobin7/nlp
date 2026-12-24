import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { advancedApi } from '../services/advancedApi';

export const EmailScanner = () => {
  const [emailData, setEmailData] = useState({
    subject: '',
    body: '',
    sender: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleScan = async () => {
    if (!emailData.body.trim()) {
      Alert.alert('Error', 'Please enter email body');
      return;
    }

    setLoading(true);
    try {
      const response = await advancedApi.analyzeEmail(emailData);
      setResult(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze email');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#FF3B30';
      case 'high': return '#FF9500';
      case 'medium': return '#5856D6';
      default: return '#34C759';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📧 Email Scanner</Text>
        <Text style={styles.subtitle}>Paste email content to detect phishing/fraud</Text>
      </View>

      <View style={styles.inputSection}>
        <Text style={styles.label}>Subject (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Email subject line"
          value={emailData.subject}
          onChangeText={(text) => setEmailData({...emailData, subject: text})}
        />

        <Text style={styles.label}>Sender (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="sender@domain.com"
          value={emailData.sender}
          onChangeText={(text) => setEmailData({...emailData, sender: text})}
        />

        <Text style={styles.label}>Email Body</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Paste full email content here..."
          value={emailData.body}
          onChangeText={(text) => setEmailData({...emailData, body: text})}
          multiline
          numberOfLines={6}
        />

        <TouchableOpacity style={styles.button} onPress={handleScan} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Scan Email</Text>}
        </TouchableOpacity>
      </View>

      {result && (
        <View style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <Text style={[styles.resultTitle, { color: getSeverityColor(result.severity) }]}>
              {result.is_phishing ? '⚠️ PHISHING DETECTED' : '✅ EMAIL SAFE'}
            </Text>
            <Text style={styles.confidence}>Confidence: {Math.round(result.confidence * 100)}%</Text>
          </View>

          <Text style={styles.evidenceTitle}>Evidence Found:</Text>
          <View style={styles.evidenceList}>
            {result.evidence.map((item, i) => (
              <Text key={i} style={styles.evidenceItem}>• {item}</Text>
            ))}
          </View>

          <View style={styles.authSection}>
            <Text style={styles.authTitle}>Authentication Status:</Text>
            <Text style={styles.authItem}>SPF: {result.authentication_status.spf}</Text>
            <Text style={styles.authItem}>DKIM: {result.authentication_status.dkim}</Text>
            <Text style={styles.authItem}>DMARC: {result.authentication_status.dmarc}</Text>
          </View>

          <Text style={styles.explanation}>{result.explanation}</Text>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: getSeverityColor(result.severity) }]}>
            <Text style={styles.actionButtonText}>{result.recommended_action.replace('_', ' ')}</Text>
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
  label: { fontSize: 14, fontWeight: '500', marginBottom: 8, color: '#1D1D1F' },
  input: { borderWidth: 1, borderColor: '#E5E5E7', borderRadius: 8, padding: 12, fontSize: 14, marginBottom: 16, backgroundColor: '#F8F9FA' },
  textArea: { height: 120, textAlignVertical: 'top' },
  button: { backgroundColor: '#0071E3', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resultCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  resultTitle: { fontSize: 18, fontWeight: '600' },
  confidence: { fontSize: 12, color: '#86868B' },
  evidenceTitle: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#1D1D1F' },
  evidenceList: { marginBottom: 16 },
  evidenceItem: { fontSize: 13, color: '#1D1D1F', marginBottom: 4 },
  authSection: { backgroundColor: '#F8F9FA', borderRadius: 8, padding: 12, marginBottom: 16 },
  authTitle: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  authItem: { fontSize: 12, color: '#86868B', marginBottom: 4 },
  explanation: { fontSize: 13, color: '#1D1D1F', lineHeight: 20, marginBottom: 16 },
  actionButton: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' }
});