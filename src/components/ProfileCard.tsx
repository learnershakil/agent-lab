import React, { useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AgentProfile } from '../types/profile';
import { Theme, getAvatarColor } from '../constants/theme';

interface ProfileCardProps {
  profile: AgentProfile;
  onPress: (profile: AgentProfile) => void;
  onOpenActions: (profile: AgentProfile) => void;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  onPress,
  onOpenActions,
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const [progressAnim] = useState(() => new Animated.Value(0));
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const triggeredRef = useRef<boolean>(false);

  const avatar = useMemo(() => getAvatarColor(profile.id), [profile.id]);

  const startLongPress = () => {
    triggeredRef.current = false;
    startTimeRef.current = Date.now();
    setIsPressing(true);

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();

    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start();

    hapticIntervalRef.current = setInterval(() => {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }, 750);

    timerRef.current = setTimeout(() => {
      triggeredRef.current = true;
      cleanupTimers();

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();

      setIsPressing(false);
      onOpenActions(profile);
    }, 3000);
  };

  const cancelLongPress = () => {
    const elapsed = Date.now() - startTimeRef.current;
    cleanupTimers();

    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();

    Animated.timing(progressAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: false,
    }).start();

    setIsPressing(false);

    if (!triggeredRef.current && elapsed < 600) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      onPress(profile);
    }
  };

  const cleanupTimers = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (hapticIntervalRef.current) {
      clearInterval(hapticIntervalRef.current);
      hapticIntervalRef.current = null;
    }
  };

  const progressWidth = useMemo(
    () =>
      progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      }),
    [progressAnim]
  );

  const initials = useMemo(() => {
    const words = profile.name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }, [profile.name]);

  const lastActiveText = useMemo(() => {
    if (!profile.lastOpenedAt) return 'Never opened';
    const mins = Math.floor(Math.max(0, Date.now() - profile.lastOpenedAt) / 60000);
    if (mins < 1) return 'Active just now';
    if (mins < 60) return `Active ${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Active ${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `Active ${days}d ago`;
  }, [profile.lastOpenedAt]);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableWithoutFeedback
        onPressIn={startLongPress}
        onPressOut={cancelLongPress}
        accessibilityRole="button"
        accessibilityLabel={`Profile ${profile.name}. Hold 3 seconds to manage.`}
      >
        <View style={[styles.card, isPressing && styles.cardActive]}>
          {isPressing && (
            <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
          )}

          <View style={styles.contentRow}>
            <View style={[styles.avatar, { backgroundColor: avatar.bg, borderColor: avatar.border }]}>
              <Text style={[styles.avatarText, { color: avatar.text }]}>
                {initials}
              </Text>
            </View>

            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1}>
                  {profile.name}
                </Text>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.servicePill}>
                  <Ionicons name="lock-closed" size={10} color={Theme.colors.primary} />
                  <Text style={styles.serviceText}>Muse.ai</Text>
                </View>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.lastActiveText}>{lastActiveText}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                onOpenActions(profile);
              }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel={`Manage ${profile.name}`}
            >
              <Ionicons name="ellipsis-vertical" size={18} color={Theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {isPressing && (
            <View style={styles.holdBanner}>
              <Ionicons name="timer-outline" size={12} color={Theme.colors.primary} />
              <Text style={styles.holdBannerText}>Holding 3s for actions...</Text>
            </View>
          )}
        </View>
      </TouchableWithoutFeedback>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  cardActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.surfaceElevated,
  },
  progressBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderRightWidth: 2,
    borderRightColor: Theme.colors.primary,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.md,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: Theme.colors.text,
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  servicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Theme.borderRadius.xs,
  },
  serviceText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  dot: {
    color: Theme.colors.textMuted,
    fontSize: 12,
    marginHorizontal: 6,
  },
  lastActiveText: {
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
  menuButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Theme.spacing.xs,
  },
  holdBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.2)',
  },
  holdBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
});
