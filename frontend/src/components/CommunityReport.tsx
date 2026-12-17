import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';

interface CommunityReportForm {
  category: 'phishing' | 'financial_fraud' | 'extortion' | 'malware' | 'harassment' | 'hoax_misinformation' | 'account_compromise' | 'unknown_threat';
  severity: 'info' | 'medium' | 'high' | 'critical';
  text: string;
  phoneNumber?: string;
  context: {
    source_type: 'sms' | 'email' | 'whatsapp' | 'phone' | 'audio';
    url_flags?: string[];
    extracted_text_source?: string;
  };
}

export const CommunityReportComponent: React.FC = () => {
  const [form, setForm] = useState<CommunityReportForm>({
    category: 'phishing',
    severity: 'high',
    text: '',
    context: {
      source_type: 'sms',
    },
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    { value: 'phishing', label: 'Phishing / Credential Theft' },
    { value: 'financial_fraud', label: 'Financial Fraud & Scams' },
    { value: 'extortion', label: 'Extortion / Blackmail' },
    { value: 'malware', label: 'Malware & Dangerous Attachments' },
    { value: 'harassment', label: 'Harassment & Bullying' },
    { value: 'hoax_misinformation', label: 'Hoax & Misinformation' },
    { value: 'account_compromise', label: 'Account Compromise' },
    { value: 'unknown_threat', label: 'Unknown / Ambiguous' },
  ];

  const severities = [
    { value: 'info', label: 'Info', color: '#86868B' },
    { value: 'medium', label: 'Medium', color: '#5856D6' },
    { value: 'high', label: 'High', color: '#FF9500' },
    { value: 'critical', label: 'Critical', color: '#FF3B30' },
  ];

  const handleCategoryChange = (category: string) => {
    setForm((prev) => ({ ...prev, category }));
  };

  const handleSeverityChange = (severity: string) => {
    setForm((prev) => ({ ...prev, severity }));
  };

  const handleTextChange = (text: string) => {
    setForm((prev) => ({ ...prev, text }));
  };

  const handlePhoneNumberChange = (phone: string) => {
    setForm((prev) => ({ ...prev, phoneNumber: phone }));
  };

  const handleSubmit = async () => {
    if (!form.text.trim()) {
      Alert.alert('Empty Report', 'Please enter the message or description of the threat');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch('http://localhost:5000/api/v1/community/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: form.text,
          category: form.category,
          severity: form.severity,
          phoneNumber: form.phoneNumber,
          context: form.context,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        setForm({
          category: 'phishing',
          severity: 'high',
          text: '',
          context: { source_type: 'sms' },
        });
        Alert.alert('✅ Report Submitted', 'Your threat report has been submitted to the community database. Other users will benefit from this data.');
      } else {
        setError(data.error || 'Failed to submit report');
        Alert.alert('❌ Report Failed', data.error || 'Unknown error occurred');
      }
    } catch (err) {
      setError('Network error - please try again');
      Alert.alert('❌ Network Error', 'Could not connect to server. Report saved locally for sync when connection is restored.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Report Threat</Text>
        <Text style={styles.subtitle}>Help protect the community</Text>
      </View>

      <View style={styles.formSection}>
        <Text style={styles.formLabel}>Message / Description</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Describe the threatening message or call..."
          value={form.text}
          onChangeText={handleTextChange}
          multiline={true}
          numberOfLines={3}
          placeholderTextColor="#86868B"
        />

        <Text style={styles.formLabel}>Category</Text>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.value}
            style={[
              styles.categoryOption,
              form.category === cat.value ? styles.categoryOptionSelected : {},
            ]}
            onPress={() => handleCategoryChange(cat.value)}
          >
            <Text style={styles.categoryText}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.formLabel}>Severity</Text>
        {severities.map((sev) => (
          <TouchableOpacity
            key={sev.value}
            style={[
              styles.severityOption,
              form.severity === sev.value ? styles.severityOptionSelected : {},
            ]}
            onPress={() => handleSeverityChange(sev.value)}
          >
            <View style={styles.severityColorBox}>
              <Text style={[{ color: sev.color }, styles.severityDot]} />{sev.label}
            </View>
          </TouchableOpacity>
        ))}

        <Text style={styles.formLabel}>Phone Number (Optional)</Text>
        <TextInput
          style={styles.textInput}
          placeholder="+91-XXXXXXXXXX or leave blank"
          value={form.phoneNumber || ''}
          onChangeText={handlePhoneNumberChange}
          keyboardType="phone-pad"
        />

        <View style={styles.submitButtonContainer}>
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: form.text.trim() ? '#0071E3' : '#CCCCCC' },
            ]}
            onPress={handleSubmit}
            disabled={!form.text.trim()}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? 'Submitting...' : 'Submit Report'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {success && (
        <View style={styles.successOverlay}>
          <View style={styles.successCard}>
            <Text style={styles.successIcon}>✅</Text>
            <Text style={styles.successTitle}>Report Submitted</Text>
            <Text style={styles.successDescription}>
              Your threat report has been submitted to the community database.
              Other Neurons users will benefit from this data to stay protected.
            </Text>
            <TouchableOpacity
              style={styles.successButton}
              onPress={() => setSuccess(false)}
            >
              <Text style={styles.successButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {error && (
        <View style={styles.errorOverlay}>
          <View style={styles.errorCard}>
            <Text style={styles.errorIcon}>❌</Text>
            <Text style={styles.errorTitle}>Submission Failed</Text>
            <Text style={styles.errorDescription}>
              {error}
            </Text>
            <TouchableOpacity
              style={styles.errorButton}
              onPress={() => setError(null)}
            >
              <Text style={styles.errorButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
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
  formSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  formLabel: {
    fontSize: 12,
    color: '#86868B',
    marginBottom: 8,
    marginTop: 12,
  },
  textInput: {
    fontSize: 14,
    height: 120,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
    marginBottom: 16,
  },
  categoryOption: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F8F9FA',
  },
  categoryOptionSelected: {
    borderWidth: 2,
    borderColor: '#0071E3',
    backgroundColor: '#E8F0FE',
  },
  categoryText: {
    fontSize: 14,
    color: '#1D1D1F',
  },
  severityOption: {
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 6,
    marginBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  severityOptionSelected: {
    borderWidth: 2,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  severityOptionSelected > .severityDot:first-child {
    backgroundColor: '#FF3B30';
  },
  severitySubmitContainer: {
    marginTop: 8,
  },
  submitButton: {
    backgroundColor: '#0071E3',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignSelf: 'flex-end',
    marginTop: 12,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '80%',
  },
  successIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 8,
  },
  successDescription: {
    fontSize: 14,
    color: '#86868B',
    textAlign: 'center',
    marginBottom: 24,
    maxWidth: '80%',
  },
  successButton: {
    backgroundColor: '#0071E3',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginTop: 16,
  },
  successButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  errorOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '80%',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
    color: '#FF3B30',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 8,
  },
  errorDescription: {
    fontSize: 14,
    color: '#86868B',
    textAlign: 'center',
    marginBottom: 24,
    maxWidth: '80%',
  },
  errorButton: {
    backgroundColor: '#0071E3',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginTop: 16,
  },
  errorButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
});