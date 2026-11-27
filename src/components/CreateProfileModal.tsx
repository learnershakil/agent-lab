import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Modal,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Theme } from '../constants/theme';

interface CreateProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (name: string, shortDescription?: string, description?: string) => Promise<void>;
  suggestedIndex?: number;
}

const CreateProfileForm: React.FC<{
  onClose: () => void;
  onCreate: (name: string, shortDescription?: string, description?: string) => Promise<void>;
  suggestedIndex: number;
}> = ({ onClose, onCreate, suggestedIndex }) => {
  const [name, setName] = useState(`Agent ${suggestedIndex}`);
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    // Only focus the name field once upon mounting the form
    const timer = setTimeout(() => {
      nameInputRef.current?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a profile name');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await onCreate(
        trimmed,
        shortDescription.trim() || undefined,
        description.trim() || undefined
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.dialog}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Ionicons name="finger-print" size={24} color={Theme.colors.primary} />
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>New Agent Profile</Text>
          <Text style={styles.subtitle}>
            Creates an independent, isolated browser container for Muse.ai.
          </Text>
        </View>
      </View>

      {/* Form */}
      <View style={styles.body}>
        <Text style={styles.inputLabel}>PROFILE NAME</Text>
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
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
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
            placeholder="e.g. Personal AI Assistant | Research & Management"
            placeholderTextColor={Theme.colors.textMuted}
            returnKeyType="next"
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

        <Text style={[styles.inputLabel, { marginTop: Theme.spacing.md }]}>
          DETAILED DESCRIPTION (OPTIONAL)
        </Text>
        <View style={[styles.inputWrapper, styles.multilineWrapper]}>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={description}
            onChangeText={setDescription}
            placeholder="Detailed explanation of responsibilities, prompt instructions, or notes..."
            placeholderTextColor={Theme.colors.textMuted}
            multiline
            numberOfLines={3}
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

        <View style={styles.securityPill}>
          <Ionicons name="shield-checkmark" size={14} color={Theme.colors.success} />
          <Text style={styles.securityText}>
            Cookies, LocalStorage & Cache will be completely sandboxed.
          </Text>
        </View>
      </View>

      {/* Actions */}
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
          activeOpacity={0.8}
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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <CreateProfileForm
          key={`create_form_${suggestedIndex}`}
          onClose={onClose}
          onCreate={onCreate}
          suggestedIndex={suggestedIndex}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceBorder,
    padding: Theme.spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  body: {
    marginBottom: Theme.spacing.xl,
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
    height: 48,
    color: Theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  multilineWrapper: {
    paddingVertical: Theme.spacing.sm,
  },
  multilineInput: {
    height: 72,
    fontWeight: '400',
    fontSize: 14,
  },
  clearBtn: {
    padding: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  errorText: {
    fontSize: 12,
    color: Theme.colors.danger,
  },
  securityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.successBg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Theme.borderRadius.sm,
    marginTop: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.successBorder,
  },
  securityText: {
    fontSize: 12,
    color: Theme.colors.success,
    flex: 1,
    lineHeight: 16,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Theme.spacing.md,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.md,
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
    backgroundColor: Theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.md,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createText: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.background,
  },
});
