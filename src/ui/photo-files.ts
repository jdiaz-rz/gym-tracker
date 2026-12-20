// Tomar o elegir la foto de una máquina y achicarla (lado mayor 1600 px, JPEG) para guardarla en la base.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const MAX_SIDE = 1600;
const QUALITY = 0.7;

export type PhotoSource = 'camera' | 'library';

/** Devuelve la foto achicada en base64 (sin prefijo), o null si se canceló. */
export async function pickPhoto(source: PhotoSource): Promise<string | null> {
  if (source === 'camera' && Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('la app no tiene permiso para usar la cámara. Dáselo en los ajustes del celular.');
    }
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const asset = result.assets[0];

  const ctx = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    ctx.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG, base64: true });
  if (!saved.base64) throw new Error('no se pudo preparar la foto.');
  // En el navegador puede venir con el prefijo data:.
  return saved.base64.replace(/^data:[^,]*,/, '');
}
