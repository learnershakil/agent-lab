import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AgentProfile } from '../types/profile';
import { Theme } from '../constants/theme';

interface ProfileManagementModalProps {
  profile: AgentProfile | null;
  visible: boolean;
  onClose: () => void;
  onRename: (id: string, newName: string) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type ModalViewMode = 'menu' | 'rename' | 'confirm_clear' | 'confirm_delete';

const ProfileManagementContent: React.FC<{
  profile: AgentProfile;
  onClose: () => void;
  onRename: (id: string, newName: string) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}> = ({ profile, onClose, onRename, onClearData, onDelete }) => {
  const [viewMode, setViewMode] = useState<ModalViewMode>('menu');
  const [newName, setNewName] = useState(profile.name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartRename = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setNewName(profile.name);
    setError(null);
    setViewMode('rename');
  };

  const handleConfirmRename = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Profile name cannot be empty');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      await onRename(profile.id, trimmed);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to rename profile');
    } finally {
      setLoading(false);
    }
  };

  const handleStartClearData = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setError(null);
    setViewMode('confirm_clear');
  };

  const handleConfirmClearData = async () => {
    try {
      setLoading(true);
      setError(null);
      await onClearData(profile.id);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to clear profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartDelete = () => {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
    setError(null);
    setViewMode('confirm_delete');
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      setError(null);
      await onDelete(profile.id);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.sheet}>
      {/* Header Info */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {profile.name}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            disabled={loading}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={22} color={Theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.storageIdText} numberOfLines={1}>
          Storage ID: {profile.nativeStorageId}
        </Text>
      </View>

      {/* VIEW: Menu */}
      {viewMode === 'menu' && (
        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleStartRename}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconContainer, { backgroundColor: 'rgba(56, 189, 248, 0.12)' }]}>
              <Ionicons name="pencil" size={18} color={Theme.colors.primary} />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Rename Profile</Text>
              <Text style={styles.menuDesc}>Change display name without resetting login session.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleStartClearData}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconContainer, { backgroundColor: Theme.colors.warningBg }]}>
              <Ionicons name="refresh-circle" size={20} color={Theme.colors.warning} />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuTitle, { color: Theme.colors.warning }]}>Clear Browser Data</Text>
              <Text style={styles.menuDesc}>Resets cookies, cache and login session; keeps profile card.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleStartDelete}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconContainer, { backgroundColor: Theme.colors.dangerBg }]}>
              <Ionicons name="trash-outline" size={18} color={Theme.colors.danger} />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={[styles.menuTitle, { color: Theme.colors.danger }]}>Delete Profile</Text>
              <Text style={styles.menuDesc}>Permanently deletes container, cookies, and metadata.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
          </TouchableOpacity>
        </View>
      )}

      {/* VIEW: Rename Dialog */}
      {viewMode === 'rename' && (
        <View style={styles.subContainer}>
          <Text style={styles.subTitle}>Rename Profile</Text>
          <Text style={styles.subDesc}>
            Enter a new name for this profile. Your Muse.ai login session remains unchanged.
          </Text>

          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={(t) => {
                setNewName(t);
                if (error) setError(null);
              }}
              autoFocus
              placeholder="New profile name"
              placeholderTextColor={Theme.colors.textMuted}
              maxLength={40}
              onSubmitEditing={handleConfirmRename}
            />
          </View>

          {error && (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={14} color={Theme.colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtnSecondary}
              onPress={() => setViewMode('menu')}
              disabled={loading}
            >
              <Text style={styles.actionBtnSecondaryText}>Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, (!newName.trim() || loading) && styles.btnDisabled]}
              onPress={handleConfirmRename}
              disabled={!newName.trim() || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Theme.colors.background} />
              ) : (
                <Text style={styles.actionBtnPrimaryText}>Save Name</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* VIEW: Clear Data Confirmation */}
      {viewMode === 'confirm_clear' && (
        <View style={styles.subContainer}>
          <View style={[styles.warningIconCircle, { backgroundColor: Theme.colors.warningBg }]}>
            <Ionicons name="refresh-circle" size={28} color={Theme.colors.warning} />
          </View>
          <Text style={styles.subTitle}>Clear All Browser Data?</Text>
          <Text style={styles.subDesc}>
            This will delete all cookies, LocalStorage, IndexedDB, and website cache for{' '}
            <Text style={{ color: Theme.colors.text, fontWeight: '700' }}>{profile.name}</Text>.
            You will be logged out of Muse.ai, but the profile card will remain.
          </Text>

          {error && (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={14} color={Theme.colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtnSecondary}
              onPress={() => setViewMode('menu')}
              disabled={loading}
            >
              <Text style={styles.actionBtnSecondaryText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnWarning, loading && styles.btnDisabled]}
              onPress={handleConfirmClearData}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.actionBtnWarningText}>Clear Data</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* VIEW: Delete Confirmation */}
      {viewMode === 'confirm_delete' && (
        <View style={styles.subContainer}>
          <View style={[styles.warningIconCircle, { backgroundColor: Theme.colors.dangerBg }]}>
            <Ionicons name="trash" size={28} color={Theme.colors.danger} />
          </View>
          <Text style={styles.subTitle}>Delete Profile Permanently?</Text>
          <Text style={styles.subDesc}>
            This will permanently remove{' '}
            <Text style={{ color: Theme.colors.text, fontWeight: '700' }}>{profile.name}</Text>{' '}
            and destroy its dedicated native storage container, cookies, and login credentials.
            This action cannot be undone.
          </Text>

          {error && (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle" size={14} color={Theme.colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtnSecondary}
              onPress={() => setViewMode('menu')}
              disabled={loading}
            >
              <Text style={styles.actionBtnSecondaryText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnDanger, loading && styles.btnDisabled]}
              onPress={handleConfirmDelete}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.actionBtnDangerText}>Delete Profile</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

export const ProfileManagementModal: React.FC<ProfileManagementModalProps> = ({
  profile,
  visible,
  onClose,
  onRename,
  onClearData,
  onDelete,
}) => {
  if (!visible || !profile) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <ProfileManagementContent
          key={`mgmt_${profile.id}`}
          profile={profile}
          onClose={onClose}
          onRename={onRename}
          onClearData={onClearData}
          onDelete={onDelete}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    padding: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xxxl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceBorder,
    paddingBottom: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.3,
    flex: 1,
  },
  storageIdText: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontFamily: Theme.fonts.mono,
    marginTop: 4,
  },
  menuContainer: {
    gap: Theme.spacing.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.surfaceElevated,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.md,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  menuDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  subContainer: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  warningIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.md,
  },
  subTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
    textAlign: 'center',
    marginBottom: Theme.spacing.xs,
  },
  subDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.md,
  },
  inputWrapper: {
    width: '100%',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    paddingHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  input: {
    height: 48,
    color: Theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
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
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: '100%',
    gap: Theme.spacing.md,
    marginTop: Theme.spacing.sm,
  },
  actionBtnSecondary: {
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.md,
  },
  actionBtnSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  actionBtnPrimary: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.md,
  },
  actionBtnPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.background,
  },
  actionBtnWarning: {
    backgroundColor: Theme.colors.warning,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.md,
  },
  actionBtnWarningText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#000',
  },
  actionBtnDanger: {
    backgroundColor: Theme.colors.danger,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.md,
  },
  actionBtnDangerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
