import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Theme } from '../constants/theme';

interface HeaderProps {
  profileCount: number;
  onAddPress: () => void;
  isIsolatedSupported?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profileCount,
  onAddPress,
  isIsolatedSupported = true,
}) => {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onAddPress();
  };

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Agents Lab</Text>
          <View style={[styles.badge, isIsolatedSupported ? styles.badgeSuccess : styles.badgeWarning]}>
            <View
              style={[
                styles.badgeDot,
                { backgroundColor: isIsolatedSupported ? Theme.colors.success : Theme.colors.warning },
              ]}
            />
            <Text
              style={[
                styles.badgeText,
                { color: isIsolatedSupported ? Theme.colors.success : Theme.colors.warning },
              ]}
            >
              {isIsolatedSupported ? 'Isolated Engine' : 'Legacy Fallback'}
            </Text>
          </View>
        </View>
        <Text style={styles.subtitle}>
          {profileCount} {profileCount === 1 ? 'Profile' : 'Profiles'} • Multi-Account Muse.ai
        </Text>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={handlePress}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Create New Agent Profile"
      >
        <Ionicons name="add" size={24} color={Theme.colors.background} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceBorder,
    backgroundColor: Theme.colors.background,
  },
  left: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Theme.borderRadius.full,
    gap: 5,
  },
  badgeSuccess: {
    backgroundColor: Theme.colors.successBg,
    borderWidth: 1,
    borderColor: Theme.colors.successBorder,
  },
  badgeWarning: {
    backgroundColor: Theme.colors.warningBg,
    borderWidth: 1,
    borderColor: Theme.colors.warningBorder,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  subtitle: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
});
