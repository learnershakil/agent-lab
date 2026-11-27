import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  Modal,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Theme } from '../constants/theme';
import { pickSquareImageFromGallery } from '../utils/media';

interface CreateProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string, shortDescription?: string, avatarUri?: string) => Promise<void>;
  suggestedIndex?: number;
}

const CreateProfileForm: React.FC<{
  onClose: () => void;
  onCreate: (name: string, shortDescription?: string, avatarUri?: string) => Promise<void>;
  suggestedIndex: number;
}> = ({ onClose, onCreate, suggestedIndex }) => {
  const [name, setName] = useState(`Agent ${suggestedIndex}`);
  const [shortDescription, setShortDescription] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const timer = setTimeout(() => nameInputRef.current?.focus(), 180);
    return () => clearTimeout(timer);
  }, []);

  const handlePickAvatar = async () => {
    try {
      const uri = await pickSquareImageFromGallery('avatar');
      if (uri) setAvatarUri(uri);
    } catch (err: any) {
      setError(err?.message || 'Unable to select image from gallery');
    }
  };

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter an agent name');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await onCreate(trimmed, shortDescription.trim() || undefined, avatarUri);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.dialog}>
      <LinearGradient
        colors={Theme.gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerBanner}
      >
        <TouchableOpacity style={styles.avatarPicker} onPress={handlePickAvatar} activeOpacity={0.8}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarPreview} />
          ) : (
            <Ionicons name="image-outline" size={24} color={Theme.colors.accent} />
          )}
          <View style={styles.avatarEditBadge}>
            <Ionicons name="camera" size={11} color={Theme.colors.background} />
          </View>
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>New Agent Profile</Text>
          <Text style={styles.subtitle}>Isolated cookies, storage, and login session.</Text>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        <View style={styles.avatarActionRow}>
          <TouchableOpacity onPress={handlePickAvatar} style={styles.galleryButton}>
            <Ionicons name="images-outline" size={14} color={Theme.colors.primaryLight} />
            <Text style={styles.galleryButtonText}>
              {avatarUri ? 'Change Avatar' : 'Choose Avatar from Gallery'}
            </Text>
          </TouchableOpacity>
          {avatarUri && (
            <TouchableOpacity onPress={() => setAvatarUri(undefined)}>
              <Text style={styles.removeAvatarText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.inputLabel}>AGENT NAME</Text>
        <View style={[styles.inputWrapper, error ? styles.inputWrapperError : null]}>
          <TextInput
            ref={nameInputRef}
            style={styles.input}
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (error) setError(null);
            }}
            placeholder="e.g. Agent 1, Research, Work"
            placeholderTextColor={Theme.colors.textMuted}
            autoCapitalize="words"
            returnKeyType="next"
            maxLength={40}
          />
          {name.length > 0 && (
            <TouchableOpacity
              onPress={() => setName('')}
              style={styles.clearBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.inputLabel, { marginTop: Theme.spacing.md }]}>
          SHORT DESCRIPTION (OPTIONAL)
        </Text>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={shortDescription}
            onChangeText={setShortDescription}
            placeholder="e.g. Personal AI Assistant | Research"
            placeholderTextColor={Theme.colors.textMuted}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            maxLength={80}
          />
          {shortDescription.length > 0 && (
            <TouchableOpacity
              onPress={() => setShortDescription('')}
              style={styles.clearBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {error && (
          <View style={styles.errorRow}>
            <Ionicons name="alert-circle" size={14} color={Theme.colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onClose}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.createButton, (!name.trim() || loading) && styles.createButtonDisabled]}
            onPress={handleSubmit}
            disabled={!name.trim() || loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Theme.colors.background} />
            ) : (
              <>
                <Text style={styles.createText}>Create & Open</Text>
                <Ionicons name="arrow-forward" size={16} color={Theme.colors.background} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export const CreateProfileModal: React.FC<CreateProfileModalProps> = ({
  visible,
  onClose,
  onCreate,
  suggestedIndex = 1,
}) => {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <ScrollView
          style={styles.scrollWrapper}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <CreateProfileForm
            key={`create_form_${suggestedIndex}`}
            onClose={onClose}
            onCreate={onCreate}
            suggestedIndex={suggestedIndex}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  scrollWrapper: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
    overflow: 'hidden',
    elevation: 10,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    padding: Theme.spacing.lg,
  },
  avatarPicker: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPreview: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  body: {
    padding: Theme.spacing.xl,
  },
  avatarActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.md,
  },
  galleryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.primaryBg,
    borderWidth: 1,
    borderColor: Theme.colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.full,
  },
  galleryButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryLight,
  },
  removeAvatarText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.danger,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: Theme.spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    paddingHorizontal: Theme.spacing.md,
  },
  inputWrapperError: {
    borderColor: Theme.colors.danger,
  },
  input: {
    flex: 1,
    height: 46,
    color: Theme.colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  clearBtn: {
    padding: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: Theme.colors.danger,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginTop: Theme.spacing.xl,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.full,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.full,
  },
  createButtonDisabled: {
    opacity: 0.45,
  },
  createText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
