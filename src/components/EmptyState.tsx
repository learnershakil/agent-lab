import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Theme } from '../constants/theme';

interface EmptyStateProps {
  onCreatePress: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onCreatePress }) => {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onCreatePress();
  };

  return (
    <View style={styles.container}>
      {/* Visual illustration badge */}
      <View style={styles.iconRingOuter}>
        <View style={styles.iconRingInner}>
          <Ionicons name="hardware-chip-outline" size={48} color={Theme.colors.primary} />
        </View>
      </View>

      <Text style={styles.title}>No AI Profiles Yet</Text>
      <Text style={styles.desc}>
        Agents Lab gives each Muse.ai account its own isolated native browser container, cookies, and session data.
      </Text>

      {/* Highlights */}
      <View style={styles.featuresList}>
        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="lock-closed" size={14} color={Theme.colors.success} />
          </View>
          <Text style={styles.featureText}>Strictly Sandboxed Browser Sessions</Text>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="swap-horizontal" size={14} color={Theme.colors.primary} />
          </View>
          <Text style={styles.featureText}>Switch Accounts Instantly Without Re-logging</Text>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="shield-checkmark" size={14} color={Theme.colors.accent} />
          </View>
          <Text style={styles.featureText}>Persistent Local Device Storage</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.createButton}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <Ionicons name="add-circle" size={20} color={Theme.colors.background} />
        <Text style={styles.createButtonText}>Create First Agent Profile</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.xxl,
    paddingVertical: Theme.spacing.xxxl,
  },
  iconRingOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.xl,
  },
  iconRingInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.4,
    marginBottom: Theme.spacing.xs,
  },
  desc: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Theme.spacing.xl,
    maxWidth: 340,
  },
  featuresList: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    padding: Theme.spacing.md,
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.xxl,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  featureIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    flex: 1,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    paddingHorizontal: Theme.spacing.xxl,
    borderRadius: Theme.borderRadius.lg,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
