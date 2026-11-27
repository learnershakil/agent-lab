import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Text,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useProfiles } from '../context/ProfileContext';
import { Header } from '../components/Header';
import { ProfileCard } from '../components/ProfileCard';
import { CreateProfileModal } from '../components/CreateProfileModal';
import { ProfileManagementModal } from '../components/ProfileManagementModal';
import { AppSettingsModal } from '../components/AppSettingsModal';
import { EmptyState } from '../components/EmptyState';
import { CompatibilityNotice } from '../components/CompatibilityNotice';
import { AgentProfile } from '../types/profile';
import { Theme } from '../constants/theme';

export default function DashboardScreen() {
  const router = useRouter();
  const {
    profiles,
    settings,
    loading,
    error,
    isolationStatus,
    createProfile,
    updateProfileDetails,
    updateSettings,
    deleteProfile,
    clearProfileData,
    clearAllSessions,
    refreshProfiles,
  } = useProfiles();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<AgentProfile | null>(null);
  const [managementModalVisible, setManagementModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleOpenProfile = (profile: AgentProfile) => {
    router.push({
      pathname: '/browser/[id]',
      params: { id: profile.id },
    });
  };

  const handleOpenActions = (profile: AgentProfile) => {
    setSelectedProfile(profile);
    setManagementModalVisible(true);
  };

  const handleCreateProfile = async (
    name: string,
    shortDescription?: string,
    avatarUri?: string
  ) => {
    const created = await createProfile(name, shortDescription, avatarUri);
    handleOpenProfile(created);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    refreshProfiles();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />

      <Header
        profileCount={profiles.length}
        appIconUri={settings.appIconUri}
        onAddPress={() => setCreateModalVisible(true)}
        onOpenSettings={() => setSettingsModalVisible(true)}
      />

      {isolationStatus && !isolationStatus.supported && (
        <View style={styles.noticeContainer}>
          <CompatibilityNotice
            info={isolationStatus.info}
            message={isolationStatus.message}
          />
        </View>
      )}

      {loading && profiles.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Initializing Agent Profiles...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      ) : profiles.length === 0 ? (
        <EmptyState onCreatePress={() => setCreateModalVisible(true)} />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ProfileCard
              profile={item}
              onPress={handleOpenProfile}
              onOpenActions={handleOpenActions}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Theme.colors.primary}
              colors={[Theme.colors.primary]}
            />
          }
        />
      )}

      <CreateProfileModal
        visible={createModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreate={handleCreateProfile}
        suggestedIndex={profiles.length + 1}
      />

      <ProfileManagementModal
        profile={selectedProfile}
        visible={managementModalVisible}
        onClose={() => {
          setManagementModalVisible(false);
          setSelectedProfile(null);
        }}
        onUpdateDetails={updateProfileDetails}
        onClearData={clearProfileData}
        onDelete={deleteProfile}
      />

      <AppSettingsModal
        visible={settingsModalVisible}
        settings={settings}
        profileCount={profiles.length}
        onClose={() => setSettingsModalVisible(false)}
        onSave={updateSettings}
        onClearAllSessions={clearAllSessions}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  noticeContainer: {
    paddingTop: Theme.spacing.md,
  },
  listContent: {
    paddingTop: Theme.spacing.md,
    paddingBottom: Theme.spacing.xxxl,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.xxl,
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  errorText: {
    fontSize: 14,
    color: Theme.colors.danger,
    textAlign: 'center',
  },
});
