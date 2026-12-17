import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, RefreshControl, Alert } from 'react-native';
import axios from 'axios';

interface CommunityThreat {
  id: string;
  category: string;
  severity: 'info' | 'medium' | 'high' | 'critical';
  text: string;
  location: string;
  reportedAt: string;
  evidence: string[];
  action_taken: 'blocked' | 'warned' | 'investigating' | 'no_action';
}

interface DashboardStats {
  totalReports: number;
  highSeverity: number;
  criticalSeverity: number;
  topCategories: string[];
  reportsLast24h: number;
}

export const CommunityDashboardComponent: React.FC = () => {
  const [threats, setThreats] = useState<CommunityThreat[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalReports: 0,
    highSeverity: 0,
    criticalSeverity: 0,
    topCategories: [],
    reportsLast24h: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchCommunityData();
  }, []);

  const fetchCommunityData = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/v1/community/threats', {
        params: { severity: 'high', recency: '24h' },
      });

      if (response.data.success) {
        setThreats(response.data.data || []);
      }

      // Fetch stats from insights endpoint
      const insightsResponse = await axios.get('http://localhost:5000/api/v1/community/insights');
      if (insightsResponse.data.success && insightsResponse.data.data) {
        const insights = insightsResponse.data.data;
        setStats({
          totalReports: insights.communityStatistics?.totalCommunityReports || 0,
          highSeverity: insights.communityStatistics?.highSeverityReports || 0,
          criticalSeverity: insights.communityStatistics?.criticalSeverityReports || 0,
          topCategories: [
            ...(insights.patternTrends?.mostCommonTactics || []).slice(0, 3),
          ],
          reportsLast24h: insights.communityStatistics?.reportsLast30h || 0,
        });
      }
    } catch (error) {
      console.error('Failed to fetch community data:', error);
      Alert.alert('Error', 'Failed to load community threats. Using local data.');
    } finally {
      setIsLoading(false);
      if (refreshing) setRefreshing(false);
    }
  };

  const renderThreat = (threat: CommunityThreat) => {
    const severityColors = {
      critical: '#FF3B30',
      high: '#FF9500',
      medium: '#5856D6',
      info: '#86868B',
    };

    const severityLabels = {
      critical: 'CRITICAL',
      high: 'HIGH',
      medium: 'MEDIUM',
      info: 'LOW',
    };

    return (
      <View key={threat.id} style={styles.threatItem}>
        <View style={styles.severityBar} style={{ backgroundColor: severityColors[threat.severity] }} />
        <View style={styles.threatInfo}>
          <Text style={styles.threatCategory}>{threat.category}</Text>
          <Text style={styles.threatSeverity}>
            {severityLabels[threat.severity]} ({threat.reportsLast24h > 0 ? `+${threat.reportsLast24h} recent` : ''})
          </Text>
        </View>
        <Text style={styles.threatText}>{threat.text.substring(0, 80)}{threat.text.length > 80 ? '...' : ''}</Text>
        <Text style={styles.threatMeta}>
          📍 {threat.location} • {new Date(threat.reportedAt).toLocaleTimeString()}
        </Text>
        <Text style={styles.threatAction}>Action: {threat.action_taken}</Text>
      </View>
    );
  };

  const renderStatsCard = (label: string, value: number | string, color: string) => (
    <View style={styles.statItem}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[{ color, fontWeight: '600' }]}>{value}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Community Threat Dashboard</Text>
        <Text style={styles.subtitle}>Shared protection data from Neurons users</Text>
      </View>

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        {renderStatsCard('📊 Total Reports', stats.totalReports, '#1D1D1F')}
        {renderStatsCard('⚠️ High Severity', stats.highSeverity, '#FF9500')}
        {renderStatsCard('🚨 Critical', stats.criticalSeverity, '#FF3B30')}
        {renderStatsCard('📈 24h', stats.reportsLast24h + '+', '#0071E3')}
      </View>

      {/* Threat List */}
      <FlatList
        data={threats}
        renderItem={({ item }) => renderThreat(item)}
        keyExtractor={(item) => item.id}
        scrollEnabled={true}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchCommunityData();
            }}
            tintColor="#0071E3"
            backgroundColor="#F5F5F7"
          />
        }
      />

      {isLoading && (
        <View style={styles.loadingState}>
          <Text>Loading community data...</Text>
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#86868B',
  },
  listContainer: {
    padding: 20,
  },
  threatItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  severityBar: {
    height: 3,
    width: '100%',
    borderRadius: 2,
    marginBottom: 8,
  },
  threatCategory: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1D1D1F',
    marginBottom: 4,
  },
  threatSeverity: {
    fontSize: 11,
    color: '#86868B',
    marginBottom: 4,
  },
  threatText: {
    fontSize: 13,
    color: '#1D1D1F',
    marginBottom: 8,
    lineHeight: 18,
  },
  threatMeta: {
    fontSize: 10,
    color: '#86868B',
    marginBottom: 6,
  },
  threatAction: {
    fontSize: 10,
    color: '#0071E3',
    marginTop: 4,
    fontWeight: '500',
  },
  loadingState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});