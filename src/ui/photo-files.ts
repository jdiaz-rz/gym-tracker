// Tomar o elegir una foto (de una máquina o del cuerpo) y achicarla (lado mayor 1600 px, JPEG) para guardarla en la base.
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { texts } from '@/i18n';

const MAX_SIDE = 1600;
const QUALITY = 0.7;

/** Las carpetas (`cache` en Android, `Caches` en iPhone) donde dejan sus archivos el selector de fotos, la cámara de la app y el que las achica. */
const TEMPORARY = /^file:.*\/caches?\/(ImagePicker|ImageManipulator|Camera)\//i;

export type PhotoSource = 'camera' | 'library';

/** Devuelve la foto achicada en base64 (sin prefijo), o null si se canceló. */
export const pickPhoto = async (source: PhotoSource): Promise<string | null> => (await pick(source))?.jpeg ?? null;

/** Una foto del cuerpo de la galería: también cuándo se tomó, y sin dejar copias en los temporales de la app. */
export async function pickBodyPhoto(): Promise<{ jpeg: string; taken: unknown } | null> {
  const photo = await pick('library', true);
  if (!photo) return null;
  for (const uri of photo.uris) forgetTemporary(uri);
  return { jpeg: photo.jpeg, taken: photo.exif?.DateTimeOriginal ?? photo.exif?.DateTime };
}

/** La foto recién tomada con la cámara de la app, achicada y sin dejar copias en los temporales. */
export async function shrinkTaken(photo: { uri: string; width: number; height: number }): Promise<string> {
  try {
    const { jpeg, uri } = await shrink(photo);
    forgetTemporary(uri);
    return jpeg;
  } finally {
    forgetTemporary(photo.uri);
  }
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
  const { jpeg, uri } = await shrink(asset);
  return { jpeg, exif: asset.exif, uris: [asset.uri, uri] };
}

async function shrink({ uri, width, height }: { uri: string; width: number; height: number }) {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    ctx.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG, base64: true });
  if (!saved.base64) throw new Error(texts().backup.photoFailed);
  // En el navegador puede venir con el prefijo data:.
  return { jpeg: saved.base64.replace(/^data:[^,]*,/, ''), uri: saved.uri };
}
