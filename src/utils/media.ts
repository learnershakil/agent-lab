import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Opens the device gallery for a 1:1 cropped square image and persists it in document storage
 * so OS cache sweeps do not remove selected avatars or app icons.
 */
export async function pickSquareImageFromGallery(prefix: string): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.85,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return null;
  }

  const pickedUri = result.assets[0].uri;
  if (Platform.OS === 'web') {
    return pickedUri;
  }

  try {
    const extMatch = pickedUri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const dest = new File(Paths.document, `${prefix}_${Date.now()}.${ext}`);
    await new File(pickedUri).copy(dest);
    return dest.uri;
  } catch {
    return pickedUri;
  }
}
