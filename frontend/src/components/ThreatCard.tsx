import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

interface ThreatCardProps {
  severity: 'critical' | 'high' | 'medium' | 'info';
  title: string;
  description: string;
  confidence: number;
  category: string;
  onAction: () => void;
}

const severityStyles = {
  critical: { backgroundColor: '#FF3B30', color: '#FFFFFF' },
  high: { backgroundColor: '#FF9500', color: '#FFFFFF' },
  medium: { backgroundColor: '#5856D6', color: '#FFFFFF' },
  info: { backgroundColor: '#86868B', color: '#FFFFFF' },
};

export const ThreatCard: React.FC<ThreatCardProps> = ({
  severity,
  title,
  description,
  confidence,
  category,
  onAction,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.severityBar} style={severityStyles[severity]} />
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={styles.confidence}>Confidence: {confidence.toFixed(1)}%</Text>
      </View>
      <TouchableOpacity style={styles.actionButton} onPress={onAction}>
        <Text style={styles.actionText}>Take Action</Text>
      </TouchableOpacity>
      <Text style={styles.category}>{category}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: width - 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  severityBar: {
    height: 4,
    width: '100%',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#86868B',
    marginBottom: 12,
  },
  confidence: {
    fontSize: 12,
    color: '#86868B',
    marginBottom: 16,
  },
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignSelf: 'flex-end',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0071E3',
  },
  category: {
    marginTop: 8,
    fontSize: 12,
    color: '#E5E5E7',
    alignSelf: 'flex-end',
  },
});