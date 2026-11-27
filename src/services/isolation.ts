import { Platform } from 'react-native';
import { MultiProfileWebviewModule, WebViewInfo } from '../../modules/multi-profile-webview';

export interface IsolationStatus {
  supported: boolean;
  info: WebViewInfo;
  message?: string;
}

export async function checkIsolationSupport(): Promise<IsolationStatus> {
  try {
    if (Platform.OS === 'web') {
      return {
        supported: false,
        info: { isMultiProfileSupported: false, platform: 'web' },
        message: 'Web platform does not support native multi-profile WebViews.',
      };
    }

    const info = await MultiProfileWebviewModule.getWebViewInfo();
    const supported = info.isMultiProfileSupported;

    return {
      supported,
      info,
      message: supported
        ? undefined
        : Platform.OS === 'android'
          ? 'Android System WebView does not support multi-profile isolation. Please update Android System WebView via Google Play Store.'
          : 'iOS 17 or higher is required for persistent multi-profile data stores.',
    };
  } catch (err: any) {
    return {
      supported: false,
      info: { isMultiProfileSupported: false },
      message: `Failed to inspect WebView multi-profile support: ${err.message}`,
    };
  }
}

export async function clearProfileDataNative(nativeStorageId: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return true;
    return await MultiProfileWebviewModule.clearProfileData(nativeStorageId);
  } catch (err) {
    console.warn(`[Isolation] Failed to clear profile data for ${nativeStorageId}`, err);
    return false;
  }
}

export async function deleteProfileNative(nativeStorageId: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return true;
    return await MultiProfileWebviewModule.deleteNativeProfile(nativeStorageId);
  } catch (err) {
    console.warn(`[Isolation] Failed to delete native profile for ${nativeStorageId}`, err);
    return false;
  }
}
