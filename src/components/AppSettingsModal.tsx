import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AppSettings } from '../types/profile';
import { Theme } from '../constants/theme';
import { DEFAULT_AGENT_URL, normalizeAgentUrl } from '../utils/security';
import { pickSquareImageFromGallery } from '../utils/media';

const DEFAULT_APP_ICON = require('../../assets/icon.png');
const PRESET_URLS = ['https://muse.ai', 'https://chatgpt.com', 'https://claude.ai'];

interface AppSettingsModalProps {
  visible: boolean;
  settings: AppSettings;
  profileCount: number;
  onClose: () => void;
  onSave: (updates: Partial<AppSettings>) => void;
  onClearAllSessions: () => Promise<void>;
}

const AppSettingsForm: React.FC<Omit<AppSettingsModalProps, 'visible'>> = ({
  settings,
  profileCount,
  onClose,
  onSave,
  onClearAllSessions,
}) => {
  const [url, setUrl] = useState(settings.defaultUrl);
  const [iconUri, setIconUri] = useState<string | undefined>(settings.appIconUri);
  const [strictSandbox, setStrictSandbox] = useState(settings.strictSandbox);
  const [clearing, setClearing] = useState(false);
  const [clearedNote, setClearedNote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickIcon = async () => {
    try {
      const uri = await pickSquareImageFromGallery('app_icon');
      if (uri) setIconUri(uri);
    } catch (err: any) {
      setError(err?.message || 'Unable to select app icon');
    }
  };

  const handleSave = () => {
    try {
      const normalized = normalizeAgentUrl(url);
      onSave({
        defaultUrl: normalized,
        appIconUri: iconUri || '',
        strictSandbox,
      });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Invalid URL');
    }
  };

  const handleClearAll = async () => {
    try {
      setClearing(true);
      await onClearAllSessions();
      setClearedNote(true);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } finally {
      setClearing(false);
    }
  };

  return (
    <View style={styles.sheet}>
      <LinearGradient
        colors={Theme.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerBanner}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="settings-outline" size={20} color={Theme.colors.accent} />
          <Text style={styles.headerTitle}>Agents Lab Settings</Text>
        </View>
        <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={22} color={Theme.colors.accent} />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* App Icon Configuration */}
        <Text style={styles.sectionLabel}>APP ICON</Text>
        <View style={styles.iconRow}>
          <Image
            source={iconUri ? { uri: iconUri } : DEFAULT_APP_ICON}
            style={styles.appIconPreview}
          />
          <View style={styles.iconButtons}>
            <TouchableOpacity style={styles.chipBtn} onPress={handlePickIcon}>
              <Ionicons name="images-outline" size={14} color={Theme.colors.primaryLight} />
              <Text style={styles.chipBtnText}>Select from Gallery</Text>
            </TouchableOpacity>
            {iconUri && (
              <TouchableOpacity onPress={() => setIconUri(undefined)}>
                <Text style={styles.resetText}>Reset to Default</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Target Agent URL */}
        <Text style={styles.sectionLabel}>DEFAULT AGENT URL</Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={(t) => {
              setUrl(t);
              if (error) setError(null);
            }}
            placeholder={DEFAULT_AGENT_URL}
            placeholderTextColor={Theme.colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
        </View>

        <View style={styles.presetsRow}>
          {PRESET_URLS.map((preset) => (
            <TouchableOpacity
              key={preset}
              style={[styles.presetPill, url === preset && styles.presetPillActive]}
              onPress={() => {
                setUrl(preset);
                if (error) setError(null);
              }}
            >
              <Text style={[styles.presetText, url === preset && styles.presetTextActive]}>
                {preset.replace('https://', '')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Strict Agent Sandbox Toggle */}
        <View style={styles.toggleRow}>
          <View style={styles.toggleInfo}>
            <Text style={styles.toggleTitle}>Strict agent sandbox</Text>
            <Text style={styles.toggleDesc}>
              Restricts top-level navigation to target URL domain & verified auth providers.
            </Text>
          </View>
          <Switch
            value={strictSandbox}
            onValueChange={setStrictSandbox}
            trackColor={{ false: '#27272A', true: Theme.colors.primary }}
            thumbColor={Theme.colors.accent}
          />
        </View>

        {/* Clear All Sessions */}
        {profileCount > 0 && (
          <TouchableOpacity
            style={styles.clearAllBtn}
            onPress={handleClearAll}
            disabled={clearing}
          >
            {clearing ? (
              <ActivityIndicator size="small" color={Theme.colors.warning} />
            ) : (
              <Ionicons name="refresh-circle-outline" size={18} color={Theme.colors.warning} />
            )}
            <Text style={styles.clearAllText}>
              {clearedNote
                ? 'All Agent Sessions Cleared'
                : `Clear Browser Data for All ${profileCount} Agents`}
            </Text>
          </TouchableOpacity>
        )}

        {error && (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={Theme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Save Settings</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export const AppSettingsModal: React.FC<AppSettingsModalProps> = ({
  visible,
  settings,
  profileCount,
  onClose,
  onSave,
  onClearAllSessions,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <AppSettingsForm
          settings={settings}
          profileCount={profileCount}
          onClose={onClose}
          onSave={onSave}
          onClearAllSessions={onClearAllSessions}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
    borderTopWidth: 1,
    borderColor: Theme.colors.primaryBorder,
    overflow: 'hidden',
    maxHeight: '88%',
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
  },
  scrollBody: {
    paddingHorizontal: Theme.spacing.xl,
  },
  bodyContent: {
    paddingTop: Theme.spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? Theme.spacing.xxxl : Theme.spacing.xl,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: Theme.spacing.xs,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  appIconPreview: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
  },
  iconButtons: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.primaryBg,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.borderRadius.full,
  },
  chipBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryLight,
  },
  resetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  inputWrapper: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    paddingHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
  },
  input: {
    height: 46,
    color: Theme.colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Theme.spacing.lg,
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Theme.borderRadius.full,
    backgroundColor: Theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
  },
  presetPillActive: {
    backgroundColor: Theme.colors.primaryBg,
    borderColor: Theme.colors.primary,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  presetTextActive: {
    color: Theme.colors.primaryLight,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Theme.spacing.md,
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    marginBottom: Theme.spacing.md,
  },
  toggleInfo: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  toggleDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  clearAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.colors.warningBg,
    borderWidth: 1,
    borderColor: Theme.colors.warningBorder,
    marginBottom: Theme.spacing.md,
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.warning,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Theme.spacing.md,
  },
  errorText: {
    fontSize: 12,
    color: Theme.colors.danger,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginTop: Theme.spacing.sm,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.lg,
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  saveBtn: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.full,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
