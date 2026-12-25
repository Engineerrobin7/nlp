import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Platform, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { ThreatCard } from './src/components/ThreatCard';
import { ActionButton } from './src/components/ActionButton';
import { ScanButton } from './src/components/ScanButton';
import { CallAnalyzerComponent } from './src/components/CallAnalyzer';
import { EmailScanner } from './src/components/EmailScanner';
import { DeepfakeScanner } from './src/components/DeepfakeScanner';
import { ChatScanner } from './src/components/ChatScanner';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import axios from 'axios';

const isAndroid = Platform.OS === 'android';

const Stack = createNativeStackNavigator();

function HomeScreen({ navigation }: any) {
  const { user, threatHistory } = useAuth();
  const [loading, setLoading] = useState(false);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading Neurons...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Neurons</Text>
        <Text style={styles.subtitle}>AI Threat Detection Platform</Text>
      </View>

      <View style={styles.scanSection}>
        <ScanButton
          onPress={() => navigation.navigate('Classification')}
          disabled={false}
        >
          <Text style={styles.scanText}>Scan Threat</Text>
        </ScanButton>

        <View style={styles.featureGrid}>
          <ActionButton
            onPress={() => navigation.navigate('EmailScanner')}
            variant="secondary"
            style={{ width: '48%', marginBottom: 10 }}
          >
            <Text style={{ fontSize: 13, fontWeight: '500' }}>📧 Email Scanner</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('DeepfakeScanner')}
            variant="secondary"
            style={{ width: '48%', marginBottom: 10 }}
          >
            <Text style={{ fontSize: 13, fontWeight: '500' }}>🎭 Deepfake Scan</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('ChatScanner')}
            variant="secondary"
            style={{ width: '48%', marginBottom: 10 }}
          >
            <Text style={{ fontSize: 13, fontWeight: '500' }}>💬 Chat Security</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('CallAnalysis')}
            variant="secondary"
            style={{ width: '48%', marginBottom: 10 }}
          >
            <Text style={{ fontSize: 13, fontWeight: '500' }}>📞 Call Analysis</Text>
          </ActionButton>
        </View>
      </View>

      {threatHistory.length > 0 && (
        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Recent Threats</Text>
          {threatHistory.slice(0, 5).map((threat, index) => (
            <ThreatCard
              key={index}
              severity={threat.severity}
              title={threat.category}
              description={`Confidence: ${(threat.confidence * (threat.confidence <= 1 ? 100 : 1)).toFixed(1)}%`}
              confidence={threat.confidence <= 1 ? threat.confidence * 100 : threat.confidence}
              category={`${threat.category}: ${threat.severity}`}
              onAction={() => navigation.navigate('Details', { threat })}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function ClassificationScreen({ navigation }: any) {
  const { text, setText, onClassify, loading, result } = useAuth();
  const [showResult, setShowResult] = useState(false);

  const handleClassify = async () => {
    if (!text.trim()) return;
    setShowResult(true);
    await onClassify(text);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 8 }}>
          <Text style={styles.backButton}>← Back to Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Classify Message</Text>
        <Text style={styles.subtitle}>Enter message text for AI threat analysis</Text>
      </View>

      <View style={styles.inputSection}>
        <TextInput
          style={styles.input}
          placeholder="Paste or type suspicious SMS, email, or message text here..."
          value={text}
          onChangeText={setText}
          multiline={true}
          numberOfLines={4}
          placeholderTextColor="#86868B"
        />
      </View>

      <View style={styles.actions}>
        <ActionButton
          title={loading ? 'Analyzing...' : 'Classify Threat'}
          onPress={handleClassify}
          variant="primary"
          disabled={loading}
        />
      </View>

      {showResult && result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>{
            result.isCriticalThreat ? '⚠️ THREAT DETECTED' : '✅ SAFE'
          }</Text>
          <ThreatCard
            severity={result.severity}
            title={`${result.displayName} (${result.category_id})`}
            description={result.explanation}
            confidence={result.confidence <= 1 ? result.confidence * 100 : result.confidence}
            category={`Severity: ${result.severity}`}
            onAction={() => navigation.goBack()}
          />
        </View>
      )}
    </View>
  );
}

function DetailsScreen({ route, navigation }: any) {
  const { threat } = route.params || {};

  if (!threat) {
    return (
      <View style={styles.container}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.header}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={{ padding: 20 }}>No threat details found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Threat Details</Text>
      </View>

      <View style={styles.threatDetails}>
        <Text style={styles.detailLabel}>Category:</Text>
        <Text style={styles.detailValue}>
          {threat.category}: {threat.severity}
        </Text>

        <Text style={styles.detailLabel}>Confidence:</Text>
        <Text style={styles.detailValue}>
          {(threat.confidence * (threat.confidence <= 1 ? 100 : 1)).toFixed(1)}%
        </Text>

        <Text style={styles.detailLabel}>Severity:</Text>
        <Text style={styles.detailValue}>
          {threat.severity}
        </Text>

        {threat.rawText ? (
          <>
            <Text style={styles.detailLabel}>Raw Content:</Text>
            <Text style={styles.detailValue}>{threat.rawText}</Text>
          </>
        ) : null}
      </View>

      <View style={styles.actions}>
        <ActionButton title="Block & Report" variant="danger" onPress={() => navigation.goBack()} />
        <ActionButton title="Mark as Safe" variant="secondary" onPress={() => navigation.goBack()} />
      </View>
    </View>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Classification" component={ClassificationScreen} />
          <Stack.Screen name="Details" component={DetailsScreen} />
          <Stack.Screen name="CallAnalysis" component={CallAnalyzerComponent} />
          <Stack.Screen name="EmailScanner" component={EmailScanner} />
          <Stack.Screen name="DeepfakeScanner" component={DeepfakeScanner} />
          <Stack.Screen name="ChatScanner" component={ChatScanner} />
        </Stack.Navigator>
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  header: {
    padding: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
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
  scanSection: {
    padding: 20,
  },
  scanText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  inputSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  input: {
    fontSize: 16,
    height: 120,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  loadingText: {
    marginLeft: 20,
    color: '#86868B',
    fontSize: 14,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1D1D1F',
  },
  detailLabel: {
    fontSize: 14,
    color: '#86868B',
    marginBottom: 2,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 15,
    color: '#1D1D1F',
    marginBottom: 12,
  },
  threatDetails: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  backButton: {
    color: '#0071E3',
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1D1D1F',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  recentSection: {
    marginBottom: 20,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
});