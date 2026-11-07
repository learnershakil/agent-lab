import { NativeModule, requireNativeModule } from 'expo';
import { WebViewInfo } from './MultiProfileWebview.types';

declare class MultiProfileWebviewModule extends NativeModule {
  isMultiProfileSupported(): Promise<boolean>;
  getWebViewInfo(): Promise<WebViewInfo>;
  deleteNativeProfile(profileName: string): Promise<boolean>;
  clearProfileData(profileName: string): Promise<boolean>;
}

export default requireNativeModule<MultiProfileWebviewModule>('MultiProfileWebview');
