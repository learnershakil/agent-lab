export interface AgentProfile {
  id: string;
  name: string;
  shortDescription?: string;
  avatarUri?: string;
  nativeStorageId: string;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
}

export interface AppSettings {
  defaultUrl: string;
  appIconUri?: string;
  strictSandbox: boolean;
}

export type ProfileActionType = 'edit' | 'clear' | 'delete';
