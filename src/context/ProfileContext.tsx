import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AgentProfile } from '../types/profile';
import * as StorageService from '../services/storage';
import * as IsolationService from '../services/isolation';

interface ProfileContextType {
  profiles: AgentProfile[];
  activeProfile: AgentProfile | null;
  loading: boolean;
  error: string | null;
  isolationStatus: IsolationService.IsolationStatus | null;
  createProfile: (name: string, shortDescription?: string, description?: string) => Promise<AgentProfile>;
  renameProfile: (id: string, newName: string) => Promise<AgentProfile>;
  updateProfileDetails: (
    id: string,
    updates: { name?: string; shortDescription?: string; description?: string }
  ) => Promise<AgentProfile>;
  deleteProfile: (id: string) => Promise<void>;
  clearProfileData: (id: string) => Promise<void>;
  refreshProfiles: () => void;
  setActiveProfileById: (id: string | null) => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<AgentProfile[]>(() => {
    try {
      return StorageService.getAllProfiles();
    } catch (e: any) {
      console.warn('[ProfileContext] Error initializing profiles:', e);
      return [];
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
      const list = StorageService.getAllProfiles();
      setProfiles(list);
    } catch (err: any) {
      console.error('[ProfileContext] Error loading profiles:', err);
      setError(err?.message || 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    IsolationService.checkIsolationSupport().then((status) => {
      if (mounted) {
        setIsolationStatus(status);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateProfile = async (
    name: string,
    shortDescription?: string,
    description?: string
  ): Promise<AgentProfile> => {
    if (!name || !name.trim()) {
      throw new Error('Profile name cannot be empty');
    }

    try {
      const newProfile = StorageService.createProfile(name, shortDescription, description);
      setProfiles((prev) => [...prev, newProfile]);
      setActiveProfile(newProfile);
      return newProfile;
    } catch (err: any) {
      console.error('[ProfileContext] Error creating profile:', err);
      throw new Error(err?.message || 'Failed to create profile');
    }
  };

  const handleUpdateProfileDetails = async (
    id: string,
    updates: { name?: string; shortDescription?: string; description?: string }
  ): Promise<AgentProfile> => {
    if (updates.name !== undefined && !updates.name.trim()) {
      throw new Error('Profile name cannot be empty');
    }

    try {
      const updated = StorageService.updateProfileDetails(id, updates);
      setProfiles((prev) => prev.map((p) => (p.id === id ? updated : p)));
      if (activeProfile?.id === id) {
        setActiveProfile(updated);
      }
      return updated;
    } catch (err: any) {
      console.error('[ProfileContext] Error updating profile details:', err);
      throw new Error(err?.message || 'Failed to update profile details');
    }
  };

  const handleRenameProfile = async (id: string, newName: string): Promise<AgentProfile> => {
    return handleUpdateProfileDetails(id, { name: newName });
  };

  const handleDeleteProfile = async (id: string): Promise<void> => {
    const target = profiles.find((p) => p.id === id);
    if (!target) return;

    try {
      await IsolationService.deleteProfileNative(target.nativeStorageId);
      StorageService.deleteProfile(id);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      if (activeProfile?.id === id) {
        setActiveProfile(null);
      }
    } catch (err: any) {
      console.error('[ProfileContext] Error deleting profile:', err);
      throw new Error(err?.message || 'Failed to delete profile');
    }
  };

  const handleClearProfileData = async (id: string): Promise<void> => {
    const target = profiles.find((p) => p.id === id);
    if (!target) return;

    try {
      await IsolationService.clearProfileDataNative(target.nativeStorageId);
      StorageService.updateProfileLastOpened(id);
      loadData();
    } catch (err: any) {
      console.error('[ProfileContext] Error clearing profile data:', err);
      throw new Error(err?.message || 'Failed to clear profile data');
    }
  };

  const setActiveProfileById = (id: string | null) => {
    if (!id) {
      setActiveProfile(null);
      return;
    }
    const found = profiles.find((p) => p.id === id) || StorageService.getProfileById(id);
    if (found) {
      StorageService.updateProfileLastOpened(found.id);
      setActiveProfile(found);
    }
  };

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        activeProfile,
        loading,
        error,
        isolationStatus,
        createProfile: handleCreateProfile,
        renameProfile: handleRenameProfile,
        updateProfileDetails: handleUpdateProfileDetails,
        deleteProfile: handleDeleteProfile,
        clearProfileData: handleClearProfileData,
        refreshProfiles: loadData,
        setActiveProfileById,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfiles = (): ProfileContextType => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfiles must be used within a ProfileProvider');
  }
  return context;
};
