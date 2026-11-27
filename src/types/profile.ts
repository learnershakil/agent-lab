export interface AgentProfile {
  id: string;
  name: string;
  shortDescription?: string;
  description?: string;
  nativeStorageId: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
}

export type ProfileActionType = 'rename' | 'clear' | 'delete';

export interface ProfileActionState {
  profile: AgentProfile;
  action: ProfileActionType;
}
