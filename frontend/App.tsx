import React, { useState, useEffect } from 'react';
import { NavigationContainer, } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Platform } from 'react-native';
import { ThreatCard } from './src/components/ThreatCard';
import { ActionButton } from './src/components/ActionButton';
import { ScanButton } from './src/components/ScanButton';
import { CallAnalyzerComponent } from './src/components/CallAnalyzer';
import { EmailScanner } from './src/components/EmailScanner';
import { DeepfakeScanner } from './src/components/DeepfakeScanner';
import { ChatScanner } from './src/components/ChatScanner';
import { useAuth } from './src/context/AuthContext';
import axios from 'axios';

// Define colors based on platform
const isAndroid = Platform.OS === 'android';
const secondaryButtonStyle = isAndroid
  ? { borderWidth: 1, borderColor: '#0071E3' }
  : {};

const Stack = createNativeStackNavigator();

function HomeScreen({ navigation }) {
  const { user, scanThreat, threatHistory } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load threat history on mount
    if (threatHistory.length === 0 && user) {
      // Fetch from backend
      axios.get('/api/v1/threats', {
        params: { userId: user._id }
      })
      .then(res => {
        // Handle response
      })
      .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user, threatHistory]);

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
        <Text style={styles.subtitle}>AI Threat Detection</Text>
      </View>

      <View style={styles.scanSection}>
        <ScanButton
          onPress={() => navigation.navigate('Classification')}
          disabled={!user || !user.preferences.scanning}
        >
          <Text style={styles.scanText}>Scan Threat</Text>
        </ScanButton>

        <View style={styles.featureGrid}>
          <ActionButton
            onPress={() => navigation.navigate('EmailScanner')}
            variant="secondary"
            style={{ width: '48%' }}
          >
            <Text style={{ fontSize: 12 }}>📧 Email Scanner</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('DeepfakeScanner')}
            variant="secondary"
            style={{ width: '48%' }}
          >
            <Text style={{ fontSize: 12 }}>🎭 Deepfake Scan</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('ChatScanner')}
            variant="secondary"
            style={{ width: '48%' }}
          >
            <Text style={{ fontSize: 12 }}>💬 Chat Security</Text>
          </ActionButton>
          <ActionButton
            onPress={() => navigation.navigate('CallAnalysis')}
            variant="secondary"
            style={{ width: '48%' }}
          >
            <Text style={{ fontSize: 12 }}>📞 Call Analysis</Text>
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
              description={`Confidence: ${threat.confidence.toFixed(1)}%`}
              confidence={threat.confidence * 100}
              category=`${threat.category}: ${threat.severity}`
              onAction={() => navigation.navigate('Details', { threat })}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function ClassificationScreen({ navigation, route }) {
  const { text, setText, onClassify, loading, result } = useAuth();
  const [showResult, setShowResult] = useState(false);

  const handleClassify = async () => {
    if (!text.trim()) return;

    setShowResult(true);
    onClassify(text);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Classify Message</Text>
        <Text style={styles.subtitle}>Enter message text for analysis</Text>
      </View>

      <View style={styles.inputSection}>
        <TextInput
          style={styles.input}
          placeholder="Enter message text..."
          value={text}
          onChangeText={setText}
          multiline={true}
          numberOfLines={3}
          placeholderTextColor="#86868B"
        />
      </View>

      <View style={styles.actions}>
        <ActionButton
          title="Classify"
          onPress={handleClassify}
          variant="primary"
          disabled={loading}
        />
        {loading && <Text style={styles.loadingText}>Analyzing...</Text>}
      </View>

      {showResult && result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>{
            result.isCriticalThreat ? '⚠️ THREAT DETECTED' : '✅ SAFE'
          }</Text>
          <ThreatCard
            severity={result.severity}
            title=`${result.displayName} (${result.category_id})`
            description={result.explanation}
            confidence={result.confidence * 100}
            category={`Severity: ${result.severity}`}
            onAction={() => navigation.goBack()}
          />
        </View>
      )}
    </View>
  );
}

function DetailsScreen({ route }) {
  const { threat } = route.params;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Threat Details</Text>
        <TouchableOpacity onPress={route.goBack}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.threatDetails}>
        <Text style={styles.detailLabel}>Category:</Text>
        <Text style={styles.detailValue}>
          {threat.category}: {threat.severity}
        </Text>

        <Text style={styles.detailLabel}>Confidence:</Text>
        <Text style={styles.detailValue}>
          {threat.confidence.toFixed(1)}%
        </Text>

        <Text style={styles.detailLabel}>Severity:</Text>
        <Text style={styles.detailValue}>
          {threat.severity}
        </Text>

        <Text style={styles.detailLabel}>Raw Text:</Text>
        <Text style={styles.detailValue}>{threat.rawText.substring(0, 100)}...</Text>
      </View>

      <View style={styles.actions}>
        <ActionButton title="Block & Report" variant="danger" />
        <ActionButton title="Mark as Safe" variant="secondary" />
      </View>
    </View>
  );
}

export default function App() {
  const { user, setUser, login, signup } = useAuth();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          statusBarMode: 'dark-content',
        }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Classification" component={ClassificationScreen} />
        <Stack.Screen name="Details" component={DetailsScreen} />
        <Stack.Screen name="CallAnalysis" component={CallAnalyzerComponent} />
        <Stack.Screen name="EmailScanner" component={EmailScanner} />
        <Stack.Screen name="DeepfakeScanner" component={DeepfakeScanner} />
        <Stack.Screen name="ChatScanner" component={ChatScanner} />

        {/* Auth Screens would be rendered based on auth state */}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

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
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  inputSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  input: {
    fontSize: 16,
    height: 150,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8F9FA',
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
    padding: 24,
    margin: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1D1D1F',
  },
  detailLabel: {
    fontSize: 14,
    color: '#86868B',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: '#1D1D1F',
    marginBottom: 8,
  },
  threatDetails: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    marginTop: 20,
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
    marginTop: 12,
    paddingHorizontal: 4,
  },
});