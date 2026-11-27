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
  ScrollView,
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
  onUpdateDetails?: (
    id: string,
    updates: { name?: string; shortDescription?: string; description?: string }
  ) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type ModalViewMode = 'menu' | 'edit_details' | 'rename' | 'confirm_clear' | 'confirm_delete';

const ProfileManagementContent: React.FC<{
  profile: AgentProfile;
  onClose: () => void;
  onRename: (id: string, newName: string) => Promise<any>;
  onUpdateDetails?: (
    id: string,
    updates: { name?: string; shortDescription?: string; description?: string }
  ) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}> = ({ profile, onClose, onRename, onUpdateDetails, onClearData, onDelete }) => {
  const [viewMode, setViewMode] = useState<ModalViewMode>('menu');
  const [name, setName] = useState(profile.name);
  const [shortDescription, setShortDescription] = useState(profile.shortDescription || '');
  const [description, setDescription] = useState(profile.description || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStartEditDetails = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setName(profile.name);
    setShortDescription(profile.shortDescription || '');
    setDescription(profile.description || '');
    setError(null);
    setViewMode('edit_details');
  };

  const handleConfirmEditDetails = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Profile name cannot be empty');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      if (onUpdateDetails) {
        await onUpdateDetails(profile.id, {
          name: trimmedName,
          shortDescription: shortDescription.trim(),
          description: description.trim(),
        });
      } else {
        await onRename(profile.id, trimmedName);
      }
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile details');
    } finally {
      setLoading(false);
    }
  };

  const handleStartRename = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setName(profile.name);
    setError(null);
    setViewMode('rename');
  };

  const handleConfirmRename = async () => {
    const trimmed = name.trim();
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

        {profile.shortDescription && (
          <Text style={styles.headerShortDesc} numberOfLines={2}>
            {profile.shortDescription}
          </Text>
        )}

        {profile.description && (
          <View style={styles.descriptionCard}>
            <Text style={styles.descriptionLabel}>ABOUT AGENT</Text>
            <Text style={styles.descriptionBody}>{profile.description}</Text>
          </View>
        )}

        <Text style={styles.storageIdText} numberOfLines={1}>
          Storage ID: {profile.nativeStorageId}
        </Text>
      </View>

      {/* VIEW: Menu */}
      {viewMode === 'menu' && (
        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleStartEditDetails}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconContainer, { backgroundColor: 'rgba(56, 189, 248, 0.12)' }]}>
              <Ionicons name="create-outline" size={20} color={Theme.colors.primary} />
            </View>
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Edit Profile Details</Text>
              <Text style={styles.menuDesc}>
                Update name, short description, and detailed notes without resetting session.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
          </TouchableOpacity>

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
              <Text style={styles.menuDesc}>Quickly change display name.</Text>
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

      {/* VIEW: Edit Details Dialog */}
      {viewMode === 'edit_details' && (
        <ScrollView
          style={styles.subScrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subTitle}>Edit Profile Details</Text>
          <Text style={styles.subDesc}>
            Update agent metadata. Your Muse.ai login session and storage container remain unchanged.
          </Text>

          <Text style={styles.fieldLabel}>PROFILE NAME (REQUIRED)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (error) setError(null);
              }}
              placeholder="e.g. Agent 1"
              placeholderTextColor={Theme.colors.textMuted}
              maxLength={40}
            />
          </View>

          <Text style={styles.fieldLabel}>SHORT DESCRIPTION (OPTIONAL)</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={shortDescription}
              onChangeText={setShortDescription}
              placeholder="e.g. Personal AI Assistant | Research & Management"
              placeholderTextColor={Theme.colors.textMuted}
              maxLength={80}
            />
          </View>

          <Text style={styles.fieldLabel}>DETAILED DESCRIPTION (OPTIONAL)</Text>
          <View style={[styles.inputWrapper, styles.multilineWrapper]}>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="Responsibilities, instructions, or notes for this agent..."
              placeholderTextColor={Theme.colors.textMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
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
              <Text style={styles.actionBtnSecondaryText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, (!name.trim() || loading) && styles.btnDisabled]}
              onPress={handleConfirmEditDetails}
              disabled={!name.trim() || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Theme.colors.background} />
              ) : (
                <Text style={styles.actionBtnPrimaryText}>Save Details</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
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
              value={name}
              onChangeText={(t) => {
                setName(t);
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
              <Text style={styles.actionBtnSecondaryText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtnPrimary, (!name.trim() || loading) && styles.btnDisabled]}
              onPress={handleConfirmRename}
              disabled={!name.trim() || loading}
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

      {/* VIEW: Confirm Clear Data */}
      {viewMode === 'confirm_clear' && (
        <View style={styles.subContainer}>
          <View style={[styles.warningIconCircle, { backgroundColor: Theme.colors.warningBg }]}>
            <Ionicons name="refresh-circle" size={32} color={Theme.colors.warning} />
          </View>
          <Text style={styles.subTitle}>Clear Stored Data?</Text>
          <Text style={styles.subDesc}>
            This will log out of Muse.ai and clear all cookies, local storage, and website cache for{' '}
            <Text style={{ fontWeight: '700', color: Theme.colors.text }}>{profile.name}</Text>.
            The profile card and UUID will be retained.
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

      {/* VIEW: Confirm Delete */}
      {viewMode === 'confirm_delete' && (
        <View style={styles.subContainer}>
          <View style={[styles.warningIconCircle, { backgroundColor: Theme.colors.dangerBg }]}>
            <Ionicons name="trash" size={30} color={Theme.colors.danger} />
          </View>
          <Text style={[styles.subTitle, { color: Theme.colors.danger }]}>Delete Profile?</Text>
          <Text style={styles.subDesc}>
            Are you sure you want to permanently delete{' '}
            <Text style={{ fontWeight: '700', color: Theme.colors.text }}>{profile.name}</Text>?
            Its dedicated native browser container, cookies, and local data will be erased immediately.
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
                <Text style={styles.actionBtnDangerText}>Delete Permanently</Text>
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
  onUpdateDetails,
  onClearData,
  onDelete,
}) => {
  if (!profile) return null;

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
          key={profile.id}
          profile={profile}
          onClose={onClose}
          onRename={onRename}
          onUpdateDetails={onUpdateDetails}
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
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    backgroundColor: Theme.colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    padding: Theme.spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? Theme.spacing.xxxl : Theme.spacing.xl,
    maxHeight: '90%',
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
  headerShortDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginTop: 4,
  },
  descriptionCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.sm,
    marginTop: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
  },
  descriptionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  descriptionBody: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
  },
  storageIdText: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontFamily: Theme.fonts.mono,
    marginTop: 6,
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
  subScrollContainer: {
    paddingVertical: Theme.spacing.xs,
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
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 4,
    marginTop: 4,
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
  multilineWrapper: {
    paddingVertical: Theme.spacing.sm,
  },
  input: {
    height: 48,
    color: Theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  multilineInput: {
    height: 80,
    fontWeight: '400',
    fontSize: 14,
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
