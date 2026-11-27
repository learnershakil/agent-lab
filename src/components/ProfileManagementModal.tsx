import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AgentProfile } from '../types/profile';
import { Theme, getAvatarColor } from '../constants/theme';
import { pickSquareImageFromGallery } from '../utils/media';

interface ProfileManagementModalProps {
  profile: AgentProfile | null;
  visible: boolean;
  onClose: () => void;
  onUpdateDetails: (
    id: string,
    updates: { name?: string; shortDescription?: string; avatarUri?: string | null }
  ) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type ModalViewMode = 'menu' | 'edit_details' | 'confirm_clear' | 'confirm_delete';

const ProfileManagementContent: React.FC<{
  profile: AgentProfile;
  onClose: () => void;
  onUpdateDetails: (
    id: string,
    updates: { name?: string; shortDescription?: string; avatarUri?: string | null }
  ) => Promise<any>;
  onClearData: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}> = ({ profile, onClose, onUpdateDetails, onClearData, onDelete }) => {
  const [viewMode, setViewMode] = useState<ModalViewMode>('menu');
  const [name, setName] = useState(profile.name);
  const [shortDescription, setShortDescription] = useState(profile.shortDescription || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(profile.avatarUri || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avatarColor = getAvatarColor(profile.id);

  const handleStartEditDetails = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setName(profile.name);
    setShortDescription(profile.shortDescription || '');
    setAvatarUri(profile.avatarUri || null);
    setError(null);
    setViewMode('edit_details');
  };

  const handlePickAvatar = async () => {
    try {
      const uri = await pickSquareImageFromGallery('avatar');
      if (uri) setAvatarUri(uri);
    } catch (err: any) {
      setError(err?.message || 'Unable to select image');
    }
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
      await onUpdateDetails(profile.id, {
        name: trimmedName,
        shortDescription: shortDescription.trim(),
        avatarUri: avatarUri ?? '',
      });
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (fn: () => Promise<void>, fallbackError: string) => {
    try {
      setLoading(true);
      setError(null);
      await fn();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onClose();
    } catch (err: any) {
      setError(err?.message || fallbackError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.sheet}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Info */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {profile.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={styles.headerAvatarImage} />
            ) : (
              <View
                style={[
                  styles.headerAvatar,
                  { backgroundColor: avatarColor.bg, borderColor: avatarColor.border },
                ]}
              >
                <Text style={[styles.headerAvatarText, { color: avatarColor.text }]}>
                  {profile.name.slice(0, 2).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.headerMeta}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {profile.name}
              </Text>
              {profile.shortDescription ? (
                <Text style={styles.headerShortDesc} numberOfLines={1}>
                  {profile.shortDescription}
                </Text>
              ) : null}
              <Text style={styles.storageIdText} numberOfLines={1}>
                {profile.nativeStorageId}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={22} color={Theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* VIEW: Menu */}
        {viewMode === 'menu' && (
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleStartEditDetails}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: Theme.colors.primaryBg }]}>
                <Ionicons name="create-outline" size={20} color={Theme.colors.primaryLight} />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuTitle}>Edit Profile</Text>
                <Text style={styles.menuDesc}>Update avatar, name, and short description.</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setError(null);
                setViewMode('confirm_clear');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: Theme.colors.warningBg }]}>
                <Ionicons name="refresh-circle" size={20} color={Theme.colors.warning} />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={[styles.menuTitle, { color: Theme.colors.warning }]}>
                  Clear Browser Data
                </Text>
                <Text style={styles.menuDesc}>Resets cookies & login session; keeps card.</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                }
                setError(null);
                setViewMode('confirm_delete');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: Theme.colors.dangerBg }]}>
                <Ionicons name="trash-outline" size={18} color={Theme.colors.danger} />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={[styles.menuTitle, { color: Theme.colors.danger }]}>
                  Delete Profile
                </Text>
                <Text style={styles.menuDesc}>Permanently removes agent container & data.</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* VIEW: Edit Details */}
        {viewMode === 'edit_details' && (
          <View style={styles.editContainer}>
            <View style={styles.avatarEditRow}>
              <TouchableOpacity onPress={handlePickAvatar} style={styles.avatarPickCircle}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarPickImage} />
                ) : (
                  <Ionicons name="image-outline" size={24} color={Theme.colors.primaryLight} />
                )}
              </TouchableOpacity>
              <View style={styles.avatarEditButtons}>
                <TouchableOpacity onPress={handlePickAvatar} style={styles.galleryChip}>
                  <Ionicons name="images-outline" size={14} color={Theme.colors.primaryLight} />
                  <Text style={styles.galleryChipText}>
                    {avatarUri ? 'Change Avatar' : 'Choose Avatar from Gallery'}
                  </Text>
                </TouchableOpacity>
                {avatarUri && (
                  <TouchableOpacity onPress={() => setAvatarUri(null)}>
                    <Text style={styles.removeText}>Remove Avatar</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <Text style={styles.fieldLabel}>AGENT NAME</Text>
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
                placeholder="e.g. Personal AI Assistant | Research"
                placeholderTextColor={Theme.colors.textMuted}
                maxLength={80}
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
                  <Text style={styles.actionBtnPrimaryText}>Save Changes</Text>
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
              Clears all cookies, storage, and active session for{' '}
              <Text style={{ fontWeight: '700', color: Theme.colors.text }}>{profile.name}</Text>.
              Your profile card remains intact.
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
                onPress={() =>
                  handleConfirmAction(() => onClearData(profile.id), 'Failed to clear data')
                }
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
              Permanently delete{' '}
              <Text style={{ fontWeight: '700', color: Theme.colors.text }}>{profile.name}</Text>?
              Its isolated browser storage, cookies, and sessions will be erased immediately.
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
                onPress={() =>
                  handleConfirmAction(() => onDelete(profile.id), 'Failed to delete profile')
                }
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={styles.actionBtnDangerText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export const ProfileManagementModal: React.FC<ProfileManagementModalProps> = ({
  profile,
  visible,
  onClose,
  onUpdateDetails,
  onClearData,
  onDelete,
}) => {
  if (!profile) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <ProfileManagementContent
          key={profile.id}
          profile={profile}
          onClose={onClose}
          onUpdateDetails={onUpdateDetails}
          onClearData={onClearData}
          onDelete={onDelete}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
  },
  headerAvatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  headerMeta: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.3,
  },
  headerShortDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: Theme.colors.primaryLight,
    marginTop: 2,
  },
  storageIdText: {
    fontSize: 11,
    color: Theme.colors.textMuted,
    fontFamily: Theme.fonts.mono,
    marginTop: 2,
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
  editContainer: {
    paddingVertical: Theme.spacing.xs,
  },
  avatarEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  avatarPickCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Theme.colors.primaryBg,
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarPickImage: {
    width: 58,
    height: 58,
  },
  avatarEditButtons: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  galleryChip: {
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
  galleryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryLight,
  },
  removeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.danger,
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
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 4,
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
    height: 46,
    color: Theme.colors.text,
    fontSize: 15,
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
    borderRadius: Theme.borderRadius.full,
  },
  actionBtnSecondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  actionBtnPrimary: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.full,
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
    borderRadius: Theme.borderRadius.full,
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
    borderRadius: Theme.borderRadius.full,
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
