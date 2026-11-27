import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AgentProfile, AppSettings } from '../types/profile';
import * as StorageService from '../services/storage';
import * as IsolationService from '../services/isolation';
import { DEFAULT_AGENT_URL } from '../utils/security';

interface ProfileContextType {
  profiles: AgentProfile[];
  activeProfile: AgentProfile | null;
  settings: AppSettings;
  loading: boolean;
  error: string | null;
  isolationStatus: IsolationService.IsolationStatus | null;
  createProfile: (
    name: string,
    shortDescription?: string,
    avatarUri?: string
  ) => Promise<AgentProfile>;
  updateProfileDetails: (
    id: string,
    updates: { name?: string; shortDescription?: string; avatarUri?: string | null }
  ) => Promise<AgentProfile>;
  updateSettings: (updates: Partial<AppSettings>) => AppSettings;
  deleteProfile: (id: string) => Promise<void>;
  clearProfileData: (id: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  refreshProfiles: () => void;
  setActiveProfileById: (id: string | null) => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<AgentProfile[]>(() => {
    try {
      return StorageService.getAllProfiles();
    } catch {
      return [];
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      return StorageService.getAppSettings();
    } catch {
      return { defaultUrl: DEFAULT_AGENT_URL, strictSandbox: true };
    }
  });

  const [activeProfile, setActiveProfile] = useState<AgentProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isolationStatus, setIsolationStatus] = useState<IsolationService.IsolationStatus | null>(null);

  const loadData = useCallback(() => {
    try {
      setLoading(true);
      setError(null);
      setProfiles(StorageService.getAllProfiles());
      setSettings(StorageService.getAppSettings());
    } catch (err: any) {
      setError(err?.message || 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    IsolationService.checkIsolationSupport().then((status) => {
      if (mounted) setIsolationStatus(status);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateProfile = async (
    name: string,
    shortDescription?: string,
    avatarUri?: string
  ): Promise<AgentProfile> => {
    if (!name.trim()) throw new Error('Profile name cannot be empty');
    const newProfile = StorageService.createProfile(name, shortDescription, avatarUri);
    setProfiles((prev) => [...prev, newProfile]);
    setActiveProfile(newProfile);
    return newProfile;
  };

  const handleUpdateProfileDetails = async (
    id: string,
    updates: { name?: string; shortDescription?: string; avatarUri?: string | null }
  ): Promise<AgentProfile> => {
    if (updates.name !== undefined && !updates.name.trim()) {
      throw new Error('Profile name cannot be empty');
    }
    const updated = StorageService.updateProfileDetails(id, updates);
    setProfiles((prev) => prev.map((p) => (p.id === id ? updated : p)));
    if (activeProfile?.id === id) setActiveProfile(updated);
    return updated;
  };

  const handleUpdateSettings = (updates: Partial<AppSettings>): AppSettings => {
    const updated = StorageService.updateAppSettings(updates);
    setSettings(updated);
    return updated;
  };

  const handleDeleteProfile = async (id: string): Promise<void> => {
    const target = profiles.find((p) => p.id === id);
    if (!target) return;
    await IsolationService.deleteProfileNative(target.nativeStorageId);
    StorageService.deleteProfile(id);
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    if (activeProfile?.id === id) setActiveProfile(null);
  };

  const handleClearProfileData = async (id: string): Promise<void> => {
    const target = profiles.find((p) => p.id === id);
    if (!target) return;
    await IsolationService.clearProfileDataNative(target.nativeStorageId);
    StorageService.updateProfileLastOpened(id);
    loadData();
  };

  const handleClearAllSessions = async (): Promise<void> => {
    await Promise.all(
      profiles.map((p) => IsolationService.clearProfileDataNative(p.nativeStorageId))
    );
    loadData();
  };

  const setActiveProfileById = useCallback(
    (id: string | null) => {
      if (!id) {
        setActiveProfile(null);
        return;
      }
      const found = profiles.find((p) => p.id === id) || StorageService.getProfileById(id);
      if (found) {
        StorageService.updateProfileLastOpened(found.id);
        setActiveProfile(found);
      }
    },
    [profiles]
  );

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        activeProfile,
        settings,
        loading,
        error,
        isolationStatus,
        createProfile: handleCreateProfile,
        updateProfileDetails: handleUpdateProfileDetails,
        updateSettings: handleUpdateSettings,
        deleteProfile: handleDeleteProfile,
        clearProfileData: handleClearProfileData,
        clearAllSessions: handleClearAllSessions,
        refreshProfiles: loadData,
        setActiveProfileById,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export function useProfiles(): ProfileContextType {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfiles must be used within a ProfileProvider');
  return ctx;
}
