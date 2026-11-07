import React from 'react';
import { View, Text, StyleSheet, Linking, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../constants/theme';
import { WebViewInfo } from '../../modules/multi-profile-webview';

interface CompatibilityNoticeProps {
  info: WebViewInfo | null;
  message?: string;
}

export const CompatibilityNotice: React.FC<CompatibilityNoticeProps> = ({ info, message }) => {
  const handleOpenPlayStore = () => {
    if (Platform.OS === 'android') {
      Linking.openURL('market://details?id=com.google.android.webview').catch(() => {
        Linking.openURL('https://play.google.com/store/apps/details?id=com.google.android.webview');
      });
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.iconContainer}>
        <Ionicons name="warning" size={24} color={Theme.colors.warning} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>System WebView Notice</Text>
        <Text style={styles.desc}>
          {message ||
            'Your device’s WebView provider does not support AndroidX MULTI_PROFILE. Real cookie separation requires an updated Android System WebView.'}
        </Text>
        {info?.versionName && (
          <Text style={styles.versionText}>
            Current: {info.packageName} ({info.versionName})
          </Text>
        )}
        {Platform.OS === 'android' && (
          <TouchableOpacity style={styles.updateBtn} onPress={handleOpenPlayStore}>
            <Text style={styles.updateBtnText}>Update Android System WebView</Text>
            <Ionicons name="open-outline" size={14} color={Theme.colors.warning} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Theme.colors.warningBg,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.warningBorder,
    padding: Theme.spacing.md,
    marginHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
    gap: Theme.spacing.md,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.warning,
    marginBottom: 2,
  },
  desc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
  },
  versionText: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontFamily: Theme.fonts.mono,
    marginTop: 4,
  },
  updateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  updateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.warning,
    textDecorationLine: 'underline',
  },
});
