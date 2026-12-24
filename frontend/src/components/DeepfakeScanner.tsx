import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { advancedApi } from '../services/advancedApi';

export const DeepfakeScanner = () => {
  const [mediaUri, setMediaUri] = useState(null);
  const [mediaType, setMediaType] = useState(null); // 'video' or 'audio'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const pickMedia = async (type) => {
    try {
      if (type === 'video') {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
          allowsEditing: false,
          quality: 1,
        });
        if (!result.canceled) {
          setMediaUri(result.assets[0].uri);
          setMediaType('video');
          setResult(null);
        }
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: ['audio/m4a', 'audio/mp3', 'audio/wav', 'audio/*'],
          copyToCacheDirectory: true,
        });
        if (result.canceled === false && result.assets[0]) {
          setMediaUri(result.assets[0].uri);
          setMediaType('audio');
          setResult(null);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick media');
    }
  };

  const handleScan = async () => {
    if (!mediaUri) {
      Alert.alert('Error', 'Please select a video or audio file');
      return;
    }

    setLoading(true);
    try {
      let response;
      if (mediaType === 'video') {
        response = await advancedApi.analyzeVideo(mediaUri);
      } else {
        response = await advancedApi.analyzeAudio(mediaUri);
      }
      setResult(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze media');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (isDeepfake) => isDeepfake ? '#FF3B30' : '#34C759';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎭 Deepfake Scanner</Text>
        <Text style={styles.subtitle}>Analyze video/audio for AI-generated content</Text>
      </View>

      <View style={styles.mediaSection}>
        {mediaUri ? (
          <View style={styles.previewContainer}>
            {mediaType === 'video' ? (
              <View style={styles.videoPreview}>
                <Text style={styles.previewText}>📹 Video Selected</Text>
                <Text style={styles.fileName}>{mediaUri.split('/').pop()}</Text>
              </View>
            ) : (
              <View style={styles.audioPreview}>
                <Text style={styles.previewText}>🎵 Audio Selected</Text>
                <Text style={styles.fileName}>{mediaUri.split('/').pop()}</Text>
              </View>
            )}
            <TouchableOpacity style={styles.removeButton} onPress={() => { setMediaUri(null); setResult(null); }}>
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.pickButtons}>
            <TouchableOpacity style={[styles.pickButton, styles.videoButton]} onPress={() => pickMedia('video')}>
              <Text style={styles.pickButtonText}>📹 Pick Video</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.pickButton, styles.audioButton]} onPress={() => pickMedia('audio')}>
              <Text style={styles.pickButtonText}>🎵 Pick Audio</Text>
            </TouchableOpacity>
          </View>
        )}

        {mediaUri && (
          <TouchableOpacity style={[styles.scanButton, loading && styles.buttonDisabled]} onPress={handleScan} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.scanButtonText}>Analyze for Deepfake</Text>}
          </TouchableOpacity>
        )}
      </View>

      {result && (
        <View style={[styles.resultCard, { borderTopColor: getSeverityColor(result.is_deepfake) }]}>
          <View style={styles.resultHeader}>
            <Text style={[styles.resultTitle, { color: getSeverityColor(result.is_deepfake) }]}>
              {result.is_deepfake ? '⚠️ DEEPFAKE DETECTED' : '✅ MEDIA AUTHENTIC'}
            </Text>
            <Text style={styles.confidence}>Confidence: {Math.round(result.confidence * 100)}%</Text>
          </View>

          <View style={styles.detailsSection}>
            <Text style={styles.detailTitle}>Analysis Details:</Text>
            {result.analysis_details && (
              <>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Voice Consistency:</Text>
                  <Text style={styles.detailValue}>{Math.round((result.analysis_details.voice_consistency || 0) * 100)}%</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Lip Sync Accuracy:</Text>
                  <Text style={styles.detailValue}>{Math.round((result.analysis_details.lip_sync_accuracy || 0) * 100)}%</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Synthetic Artifacts:</Text>
                  <Text style={styles.detailValue}>{Math.round((result.analysis_details.synthetic_artifacts || 0) * 100)}%</Text>
                </View>
              </>
            )}
          </View>

          <Text style={styles.explanation}>{result.explanation}</Text>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: getSeverityColor(result.is_deepfake) }]}>
            <Text style={styles.actionButtonText}>{result.recommended_action.replace('_', ' ')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F7', padding: 16 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '600', color: '#1D1D1F' },
  subtitle: { fontSize: 14, color: '#86868B', marginTop: 4 },
  mediaSection: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  previewContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  videoPreview: { flex: 1 },
  audioPreview: { flex: 1 },
  previewText: { fontSize: 16, fontWeight: '500', color: '#1D1D1F' },
  fileName: { fontSize: 12, color: '#86868B', marginTop: 4 },
  removeButton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#FFEBEE' },
  removeButtonText: { color: '#FF3B30', fontSize: 12, fontWeight: '500' },
  pickButtons: { flexDirection: 'row', gap: 12 },
  pickButton: { flex: 1, paddingVertical: 16, borderRadius: 10, alignItems: 'center' },
  videoButton: { backgroundColor: '#E8F0FE' },
  audioButton: { backgroundColor: '#E8F5E9' },
  pickButtonText: { fontSize: 14, fontWeight: '500', color: '#1D1D1F' },
  scanButton: { backgroundColor: '#5856D6', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 16 },
  scanButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  buttonDisabled: { opacity: 0.6 },
  resultCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginTop: 16, borderTopWidth: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  resultTitle: { fontSize: 18, fontWeight: '600' },
  confidence: { fontSize: 12, color: '#86868B' },
  detailsSection: { backgroundColor: '#F8F9FA', borderRadius: 8, padding: 12, marginBottom: 16 },
  detailTitle: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#1D1D1F' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  detailLabel: { fontSize: 13, color: '#86868B' },
  detailValue: { fontSize: 13, fontWeight: '500', color: '#1D1D1F' },
  explanation: { fontSize: 13, color: '#1D1D1F', lineHeight: 20, marginBottom: 16 },
  actionButton: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  actionButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' }
});