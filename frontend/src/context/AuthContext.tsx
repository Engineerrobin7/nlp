import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  notifications: boolean;
  scanning: boolean;
}

interface User {
  _id: string;
  email: string;
  name?: string;
  preferences: UserPreferences;
}

interface ThreatRecord {
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  confidence: number;
  rawText: string;
  createdAt: string;
}

interface ClassificationResult {
  category_id: string;
  displayName: string;
  confidence: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  isCriticalThreat: boolean;
  explanation: string;
  recommended_action: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  threatHistory: ThreatRecord[];
  text: string;
  setText: (t: string) => void;
  result: ClassificationResult | null;
  onClassify: (msg: string) => Promise<void>;
  scanThreat: (msg: string) => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string, name?: string) => Promise<void>;
  logout: () => void;
  fetchHistory: () => Promise<void>;
}

const API_BASE = __DEV__ ? 'http://10.0.2.2:5000/api/v1' : 'https://your-production-api.com/api/v1';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [threatHistory, setThreatHistory] = useState<ThreatRecord[]>([]);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Load user from storage on startup
  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored = await getStoredUser();
        if (stored) {
          setUser(stored);
          await fetchHistory();
        }
      } catch (err) {
        console.error('Auth init error:', err);
      } finally {
        setAuthLoading(false);
      }
    };
    loadUser();
  }, []);

  const getStoredUser = async (): Promise<User | null> => {
    try {
      const { AsyncStorage } = await import('@react-native-async-storage/async-storage');
      const data = await AsyncStorage.getItem('neurons_user');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  };

  const storeUser = async (userData: User) => {
    try {
      const { AsyncStorage } = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.setItem('neurons_user', JSON.stringify(userData));
    } catch (err) {
      console.error('Store user error:', err);
    }
  };

  const clearUser = async () => {
    try {
      const { AsyncStorage } = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.removeItem('neurons_user');
    } catch (err) {
      console.error('Clear user error:', err);
    }
  };

  const fetchHistory = async () => {
    if (!user) return;
    try {
      const res = await api.get('/threats', { params: { userId: user._id, limit: 50 } });
      if (res.data.success && res.data.data) {
        setThreatHistory(res.data.data.map((t: any) => ({
          category: t.category,
          severity: t.severity,
          confidence: t.confidence,
          rawText: t.text,
          createdAt: t.createdAt,
        })));
      }
    } catch (err) {
      console.error('Fetch history error:', err);
    }
  };

  const onClassify = async (messageText: string) => {
    setLoading(true);
    try {
      const response = await api.post('/classify/classify', {
        text: messageText,
        context: { source_type: 'sms' },
      });

      if (response.data?.success && response.data.data) {
        const d = response.data.data;
        const res: ClassificationResult = {
          category_id: d.category_id,
          displayName: d.display_name,
          confidence: d.confidence,
          severity: d.severity,
          isCriticalThreat: d.is_critical_threat,
          explanation: d.explanation,
          recommended_action: d.recommended_action,
        };
        setResult(res);

        // Add to local history immediately
        setThreatHistory((prev) => [
          {
            category: d.category_id,
            severity: d.severity,
            confidence: d.confidence,
            rawText: messageText,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);

        // Save to backend if user logged in
        if (user) {
          await api.post('/threats', {
            userId: user._id,
            category: d.category_id,
            severity: d.severity,
            confidence: d.confidence,
            text: messageText,
            metadata: { source_type: 'sms' },
          });
        }
      }
    } catch (err) {
      console.error('Classification request failed', err);
      // Fallback to mock for offline
      const fallback: ClassificationResult = {
        category_id: 'unknown_threat',
        displayName: 'Unknown Threat',
        confidence: 0.5,
        severity: 'medium',
        isCriticalThreat: false,
        explanation: 'Offline mode - limited analysis',
        recommended_action: 'MONITOR',
      };
      setResult(fallback);
    } finally {
      setLoading(false);
    }
  };

  const scanThreat = async (messageText: string) => {
    await onClassify(messageText);
  };

  const login = async (email: string, pass: string) => {
    setLoading(true);
    try {
      const res = await api.post('/users/login', { email, password: pass });
      if (res.data?.success && res.data.data) {
        const userData: User = res.data.data;
        setUser(userData);
        await storeUser(userData);
        await fetchHistory();
      } else {
        throw new Error(res.data?.error || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (email: string, pass: string, name?: string) => {
    setLoading(true);
    try {
      const res = await api.post('/users/register', { email, password: pass, name });
      if (res.data?.success && res.data.data) {
        const userData: User = res.data.data;
        setUser(userData);
        await storeUser(userData);
      } else {
        throw new Error(res.data?.error || 'Signup failed');
      }
    } catch (err) {
      console.error('Signup error:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    setThreatHistory([]);
    await clearUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: loading || authLoading,
        threatHistory,
        text,
        setText,
        result,
        onClassify,
        scanThreat,
        login,
        signup,
        logout,
        fetchHistory,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};