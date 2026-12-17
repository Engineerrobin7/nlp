import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';

export const ActionButton: React.FC<{
  title: string;
  onPress: () => void;
  variant: 'primary' | 'secondary' | 'danger';
}> = ({ title, onPress, variant = 'primary' }) => {
  const variants = {
    primary: {
      backgroundColor: '#0071E3',
      color: '#FFFFFF',
    },
    secondary: {
      backgroundColor: '#FFFFFF',
      color: '#0071E3',
      borderWidth: 1,
      borderColor: '#0071E3',
    },
    danger: {
      backgroundColor: '#FF3B30',
      color: '#FFFFFF',
    },
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        styles[variant],
        { width: '100%' },
      ]}
      onPress={onPress}
    >
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  text: {
    fontSize: 16,
    fontWeight: '500',
  },
});