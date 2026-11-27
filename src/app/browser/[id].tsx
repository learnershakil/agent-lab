import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  BackHandler,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useProfiles } from '../../context/ProfileContext';
import {
  MultiProfileWebviewView,
  MultiProfileWebviewRef,
  NavigationState,
  LoadingProgressEvent,
  WebViewErrorEvent,
  BlockedUrlEvent,
  CompatibilityErrorEvent,
} from '../../../modules/multi-profile-webview';
import { Theme, getAvatarColor } from '../../constants/theme';
import {
  ALLOWED_MUSE_DOMAINS,
  ALLOWED_OAUTH_PROVIDERS,
  extractAllowedHostsForUrl,
} from '../../utils/security';

export default function BrowserScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profiles, settings, setActiveProfileById } = useProfiles();

  const targetUrl = settings.defaultUrl;
  const targetHosts = useMemo(() => extractAllowedHostsForUrl(targetUrl), [targetUrl]);
  const displayDomain = targetHosts[0] || 'agent';

  const allowedDomains = useMemo(
    () =>
      settings.strictSandbox
        ? [...targetHosts, ...ALLOWED_MUSE_DOMAINS, ...ALLOWED_OAUTH_PROVIDERS]
        : ['*'],
    [settings.strictSandbox, targetHosts]
  );

  const webviewRef = useRef<MultiProfileWebviewRef>(null);
  const [navState, setNavState] = useState<NavigationState>({
    url: targetUrl,
    title: displayDomain,
    canGoBack: false,
    canGoForward: false,
    loading: true,
  });

  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [progressAnim] = useState(() => new Animated.Value(0));

  const [errorInfo, setErrorInfo] = useState<WebViewErrorEvent | null>(null);
  const [blockedNotification, setBlockedNotification] = useState<string | null>(null);
  const [compatibilityError, setCompatibilityError] = useState<string | null>(null);
  const [showInfoModal, setShowInfoModal] = useState<boolean>(false);

  const profile = profiles.find((p) => p.id === id);

  const handleBackToDashboard = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.back();
  }, [router]);

  useEffect(() => {
    if (id) setActiveProfileById(id);
    return () => setActiveProfileById(null);
  }, [id, setActiveProfileById]);

  useEffect(() => {
    const onBackPress = () => {
      if (navState.canGoBack) {
        webviewRef.current?.goBack();
        return true;
      }
      handleBackToDashboard();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSub.remove();
  }, [navState.canGoBack, handleBackToDashboard]);

  const handleReload = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setErrorInfo(null);
    webviewRef.current?.reload();
  };

  const onLoadingProgress = (event: { nativeEvent: LoadingProgressEvent }) => {
    const p = event.nativeEvent.progress;
    setLoadingProgress(p);
    Animated.timing(progressAnim, {
      toValue: p >= 1 ? 0 : p,
      duration: p >= 1 ? 200 : 100,
      useNativeDriver: false,
    }).start();
  };

  const onBlockedUrl = (event: { nativeEvent: BlockedUrlEvent }) => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    setBlockedNotification(event.nativeEvent.reason);
    setTimeout(() => setBlockedNotification(null), 4500);
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={Theme.colors.danger} />
          <Text style={styles.errorTitle}>Profile Not Found</Text>
          <Text style={styles.errorDesc}>The requested agent profile could not be located.</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={() => router.replace('/')}>
            <Text style={styles.primaryButtonText}>Return to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const avatar = getAvatarColor(profile.id);
  const progressInterpolation = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />

      {/* Top Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleBackToDashboard}
          accessibilityRole="button"
          accessibilityLabel="Back to Dashboard"
        >
          <Ionicons name="chevron-back" size={24} color={Theme.colors.text} />
        </TouchableOpacity>

        <View style={styles.profileHeader}>
          {profile.avatarUri ? (
            <Image source={{ uri: profile.avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarBadge, { backgroundColor: avatar.bg, borderColor: avatar.border }]}>
              <Text style={[styles.avatarText, { color: avatar.text }]}>
                {profile.name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.titleColumn}>
            <Text style={styles.profileTitle} numberOfLines={1}>
              {profile.name}
            </Text>
            <View style={styles.domainRow}>
              <Ionicons name="lock-closed" size={10} color={Theme.colors.primaryLight} />
              <Text style={styles.domainText} numberOfLines={1}>
                {displayDomain}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightControls}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleReload}
            accessibilityRole="button"
            accessibilityLabel="Reload"
          >
            <Ionicons name="reload" size={18} color={Theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconButton}
            onPress={() => setShowInfoModal(!showInfoModal)}
            accessibilityRole="button"
            accessibilityLabel="Session Info"
          >
            <Ionicons name="information-circle-outline" size={20} color={Theme.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Animated Progress Bar */}
      {loadingProgress > 0 && loadingProgress < 1 && (
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, { width: progressInterpolation }]} />
        </View>
      )}

      {/* Blocked URL Banner */}
      {blockedNotification && (
        <View style={styles.blockedBanner}>
          <Ionicons name="shield-outline" size={16} color={Theme.colors.warning} />
          <Text style={styles.blockedText}>{blockedNotification}</Text>
        </View>
      )}

      {/* Session Info Pill Dropdown */}
      {showInfoModal && (
        <View style={styles.infoPill}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Internal Profile ID:</Text>
            <Text style={styles.infoValue}>{profile.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Native Data Store:</Text>
            <Text style={styles.infoValue}>{profile.nativeStorageId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Security Policy:</Text>
            <Text style={[styles.infoValue, { color: Theme.colors.primaryLight }]}>
              {settings.strictSandbox ? 'Strict agent sandbox' : 'Open Sandbox'}
            </Text>
          </View>
        </View>
      )}

      {/* Main Content Area */}
      <View style={styles.webviewContainer}>
        {compatibilityError ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle" size={40} color={Theme.colors.danger} />
            <Text style={styles.cardErrorTitle}>Multi-Profile Not Supported</Text>
            <Text style={styles.cardErrorDesc}>{compatibilityError}</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={handleBackToDashboard}>
              <Text style={styles.primaryButtonText}>Return to Dashboard</Text>
            </TouchableOpacity>
          </View>
        ) : errorInfo ? (
          <View style={styles.errorCard}>
            <Ionicons name="cloud-offline-outline" size={40} color={Theme.colors.warning} />
            <Text style={styles.cardErrorTitle}>Failed to Load Page</Text>
            <Text style={styles.cardErrorDesc}>
              {errorInfo.description || `Could not connect to ${displayDomain}. Check your internet connection.`}
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={handleReload}>
              <Ionicons name="reload" size={16} color={Theme.colors.background} />
              <Text style={styles.primaryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <MultiProfileWebviewView
            ref={webviewRef}
            profileName={profile.nativeStorageId}
            url={targetUrl}
            allowedDomains={allowedDomains}
            onNavigationStateChange={(e: { nativeEvent: NavigationState }) =>
              setNavState(e.nativeEvent)
            }
            onLoadingProgress={onLoadingProgress}
            onError={(e: { nativeEvent: WebViewErrorEvent }) => setErrorInfo(e.nativeEvent)}
            onBlockedUrl={onBlockedUrl}
            onCompatibilityError={(e: { nativeEvent: CompatibilityErrorEvent }) =>
              setCompatibilityError(e.nativeEvent.message)
            }
            style={styles.webview}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceBorder,
    zIndex: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Theme.spacing.sm,
  },
  avatarBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.sm,
  },
  avatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
    marginRight: Theme.spacing.sm,
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  titleColumn: {
    flex: 1,
  },
  profileTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  domainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  domainText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressTrack: {
    height: 2.5,
    backgroundColor: Theme.colors.primaryBg,
    width: '100%',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Theme.colors.primary,
  },
  blockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.warningBg,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.warningBorder,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 8,
  },
  blockedText: {
    fontSize: 12,
    color: Theme.colors.warning,
    flex: 1,
    fontWeight: '500',
  },
  infoPill: {
    backgroundColor: Theme.colors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceBorder,
    padding: Theme.spacing.md,
    gap: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontFamily: Theme.fonts.mono,
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  webview: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.xxl,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Theme.colors.text,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xs,
  },
  errorDesc: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
  },
  errorCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.xxl,
  },
  cardErrorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xs,
  },
  cardErrorDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Theme.spacing.xl,
    maxWidth: 320,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.full,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
