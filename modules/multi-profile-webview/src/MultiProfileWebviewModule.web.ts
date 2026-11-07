import { WebViewInfo } from './MultiProfileWebview.types';

export default {
  async isMultiProfileSupported(): Promise<boolean> {
    return false;
  },
  async getWebViewInfo(): Promise<WebViewInfo> {
    return {
      isMultiProfileSupported: false,
      platform: 'web'
    };
  },
  async deleteNativeProfile(_profileName: string): Promise<boolean> {
    return true;
  },
  async clearProfileData(_profileName: string): Promise<boolean> {
    return true;
  }
};
