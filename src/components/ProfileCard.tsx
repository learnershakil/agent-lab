import React, { useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableWithoutFeedback,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AgentProfile } from '../types/profile';
import { Theme, getAvatarColor } from '../constants/theme';
import { useLongPressTimer } from '../hooks/useLongPressTimer';

interface ProfileCardProps {
  profile: AgentProfile;
  onPress: (profile: AgentProfile) => void;
  onOpenActions: (profile: AgentProfile) => void;
}

function formatLastActive(lastOpenedAt?: number): string {
  if (!lastOpenedAt) return 'Ready';
  const mins = Math.floor(Math.max(0, Date.now() - lastOpenedAt) / 60000);
  if (mins < 1) return 'Active just now';
  if (mins < 60) return `Active ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Active ${hours}h ago`;
  return `Active ${Math.floor(hours / 24)}d ago`;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  onPress,
  onOpenActions,
}) => {
  const { isPressing, scaleAnim, progressWidth, onPressIn, onPressOut } = useLongPressTimer({
    durationMs: 3000,
    onShortPress: () => onPress(profile),
    onLongPressComplete: () => onOpenActions(profile),
  });

  const avatar = useMemo(() => getAvatarColor(profile.id), [profile.id]);

  const initials = useMemo(() => {
    const words = profile.name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }, [profile.name]);

  const subtitleText = profile.shortDescription?.trim()
    ? profile.shortDescription.trim()
    : formatLastActive(profile.lastOpenedAt);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableWithoutFeedback
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        accessibilityRole="button"
        accessibilityLabel={`Agent ${profile.name}. Tap to open, hold 3 seconds to manage.`}
      >
        <View style={[styles.card, isPressing && styles.cardActive]}>
          {isPressing && (
            <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
          )}

          <View style={styles.contentRow}>
            {profile.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={styles.avatarImage} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: avatar.bg, borderColor: avatar.border }]}>
                <Text style={[styles.avatarText, { color: avatar.text }]}>{initials}</Text>
              </View>
            )}

            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {profile.name}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">
                {subtitleText}
              </Text>
            </View>
          </View>

          {isPressing && (
            <View style={styles.holdBanner}>
              <Ionicons name="timer-outline" size={12} color={Theme.colors.primaryLight} />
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
    backgroundColor: 'rgba(249, 115, 22, 0.16)',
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
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryBorder,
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
  name: {
    fontSize: 17,
    fontWeight: '700',
    color: Theme.colors.text,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    marginTop: 3,
    fontWeight: '500',
  },
  holdBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
    backgroundColor: Theme.colors.primaryBg,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.primaryBorder,
  },
  holdBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.primaryLight,
  },
});
