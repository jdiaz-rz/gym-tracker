// Tomar o elegir una foto (de una máquina o del cuerpo) y achicarla (lado mayor 1600 px, JPEG) para guardarla en la base.
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { texts } from '@/i18n';

const MAX_SIDE = 1600;
const QUALITY = 0.7;

/** Las carpetas donde dejan sus archivos el selector de fotos y el que las achica. */
const TEMPORARY = /^file:.*\/cache\/(ImagePicker|ImageManipulator)\//i;

export type PhotoSource = 'camera' | 'library';

/** Devuelve la foto achicada en base64 (sin prefijo), o null si se canceló. */
export const pickPhoto = async (source: PhotoSource): Promise<string | null> => (await pick(source))?.jpeg ?? null;

/** Una foto del cuerpo: también cuándo se tomó, y sin dejar copias en los archivos temporales de la app. */
export async function pickBodyPhoto(source: PhotoSource): Promise<{ jpeg: string; taken: unknown } | null> {
  const photo = await pick(source, true);
  if (!photo) return null;
  for (const uri of photo.uris) forgetTemporary(uri);
  return { jpeg: photo.jpeg, taken: photo.exif?.DateTimeOriginal ?? photo.exif?.DateTime };
}

/** Solo borra si es un temporal de la app: la original de la galería no se toca. */
function forgetTemporary(uri: string): void {
  if (!TEMPORARY.test(uri)) return;
  try {
    new File(uri).delete();
  } catch {
    // Android limpia los temporales por su cuenta.
  }
}

async function pick(source: PhotoSource, exif = false) {
  if (source === 'camera' && Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error(texts().backup.noCamera);
    }
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif };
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
  if (!saved.base64) throw new Error(texts().backup.photoFailed);
  // En el navegador puede venir con el prefijo data:.
  return { jpeg: saved.base64.replace(/^data:[^,]*,/, ''), exif: asset.exif, uris: [asset.uri, saved.uri] };
}
