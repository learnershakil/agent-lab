import type { StyleProp, ViewStyle } from 'react-native';

export interface NavigationState {
  url: string;
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
  loading: boolean;
}

export interface LoadingProgressEvent {
  progress: number;
}

export interface WebViewErrorEvent {
  errorCode: number;
  description: string;
  failingUrl: string;
}

export interface BlockedUrlEvent {
  url: string;
  host?: string;
  reason: string;
}

export interface CompatibilityErrorEvent {
  message: string;
  supported: boolean;
}

export interface WebViewInfo {
  isMultiProfileSupported: boolean;
  packageName?: string;
  versionName?: string;
  versionCode?: number;
  androidVersion?: string;
  sdkInt?: number;
  platform?: string;
  systemVersion?: string;
  model?: string;
}

export interface MultiProfileWebviewViewProps {
  profileName: string;
  url: string;
  allowedDomains?: string[];
  onNavigationStateChange?: (event: { nativeEvent: NavigationState }) => void;
  onLoadingProgress?: (event: { nativeEvent: LoadingProgressEvent }) => void;
  onError?: (event: { nativeEvent: WebViewErrorEvent }) => void;
  onBlockedUrl?: (event: { nativeEvent: BlockedUrlEvent }) => void;
  onCompatibilityError?: (event: { nativeEvent: CompatibilityErrorEvent }) => void;
  style?: StyleProp<ViewStyle>;
}

export interface MultiProfileWebviewRef {
  reload: () => Promise<void>;
  goBack: () => Promise<boolean>;
  canGoBack: () => Promise<boolean>;
}
