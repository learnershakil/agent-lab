import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
      <LinearGradient
        colors={Theme.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconBadge}
      >
        <Ionicons name="hardware-chip-outline" size={44} color={Theme.colors.accent} />
      </LinearGradient>

      <Text style={styles.title}>No Agents Yet</Text>
      <Text style={styles.desc}>
        Create isolated browser profiles so every agent maintains its own cookies, storage, and login session.
      </Text>

      <View style={styles.featuresList}>
        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="lock-closed" size={14} color={Theme.colors.primaryLight} />
          </View>
          <Text style={styles.featureText}>Independent Sandboxed Sessions</Text>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="swap-horizontal" size={14} color={Theme.colors.primary} />
          </View>
          <Text style={styles.featureText}>Switch Agents Instantly Without Re-logging</Text>
        </View>

        <View style={styles.featureItem}>
          <View style={styles.featureIcon}>
            <Ionicons name="options-outline" size={14} color={Theme.colors.accent} />
          </View>
          <Text style={styles.featureText}>Hold “Agents Lab” 3s for URL & App Settings</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.createButton} onPress={handlePress} activeOpacity={0.85}>
        <Ionicons name="add-circle" size={20} color={Theme.colors.background} />
        <Text style={styles.createButtonText}>Create First Agent</Text>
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
  iconBadge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.xl,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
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
    maxWidth: 330,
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
    backgroundColor: Theme.colors.accent,
    paddingVertical: 14,
    paddingHorizontal: Theme.spacing.xxl,
    borderRadius: Theme.borderRadius.full,
    elevation: 4,
  },
  createButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
