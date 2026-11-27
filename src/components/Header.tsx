import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Animated,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Theme } from '../constants/theme';
import { useLongPressTimer } from '../hooks/useLongPressTimer';

const DEFAULT_APP_ICON = require('../../assets/icon.png');

interface HeaderProps {
  profileCount: number;
  appIconUri?: string;
  onAddPress: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profileCount,
  appIconUri,
  onAddPress,
  onOpenSettings,
}) => {
  const { isPressing, scaleAnim, progressWidth, onPressIn, onPressOut } = useLongPressTimer({
    durationMs: 3000,
    onLongPressComplete: onOpenSettings,
  });

  const handleAdd = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onAddPress();
  };

  return (
    <LinearGradient
      colors={Theme.gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <View style={styles.row}>
        <TouchableWithoutFeedback
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityRole="button"
          accessibilityLabel="Agents Lab. Hold 3 seconds for settings."
        >
          <Animated.View style={[styles.brandTouchArea, { transform: [{ scale: scaleAnim }] }]}>
            <Image
              source={appIconUri ? { uri: appIconUri } : DEFAULT_APP_ICON}
              style={styles.appIcon}
            />
            <View style={styles.brandText}>
              <Text style={styles.title}>Agents Lab</Text>
              <Text style={styles.subtitle}>
                {profileCount} {profileCount === 1 ? 'Agent' : 'Agents'}
              </Text>
            </View>
          </Animated.View>
        </TouchableWithoutFeedback>

        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAdd}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Create New Agent"
        >
          <Ionicons name="add" size={24} color={Theme.colors.background} />
        </TouchableOpacity>
      </View>

      {isPressing && (
        <View style={styles.holdTrack}>
          <Animated.View style={[styles.holdFill, { width: progressWidth }]} />
        </View>
      )}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    borderBottomLeftRadius: Theme.borderRadius.xl,
    borderBottomRightRadius: Theme.borderRadius.xl,
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderColor: Theme.colors.primaryBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.lg,
  },
  brandTouchArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    paddingVertical: 2,
  },
  appIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  brandText: {
    flex: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.78)',
    fontWeight: '500',
    marginTop: 1,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  holdTrack: {
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  holdFill: {
    height: '100%',
    backgroundColor: Theme.colors.accent,
  },
});
