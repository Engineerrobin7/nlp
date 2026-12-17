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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>({
    _id: 'user_123',
    email: 'user@neurons.ai',
    name: 'Security Admin',
    preferences: {
      theme: 'light',
      notifications: true,
      scanning: true,
    },
  });
  const [threatHistory, setThreatHistory] = useState<ThreatRecord[]>([
    {
      category: 'phishing',
      severity: 'high',
      confidence: 0.94,
      rawText: 'Your account has been suspended. Verify your KYC immediately.',
      createdAt: new Date().toISOString(),
    },
    {
      category: 'bomb_threats',
      severity: 'critical',
      confidence: 1.0,
      rawText: 'Building me bomb laga diya hai, 1 ghante me blast hoga.',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ]);
  const [text, setText] = useState('');
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const onClassify = async (messageText: string) => {
    setLoading(true);
    try {
      const response = await axios.post('/api/v1/classify/classify', {
        text: messageText,
        context: { source_type: 'sms' },
      });

      if (response.data && response.data.data) {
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

        // Add to history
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
      }
    } catch (err) {
      console.error('Classification request failed', err);
    } finally {
      setLoading(false);
    }
  };

  const scanThreat = async (messageText: string) => {
    await onClassify(messageText);
  };

  const login = async (email: string, pass: string) => {
    // Auth logic placeholder
  };

  const signup = async (email: string, pass: string, name?: string) => {
    // Signup logic placeholder
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        threatHistory,
        text,
        setText,
        result,
        onClassify,
        scanThreat,
        login,
        signup,
        logout,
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
