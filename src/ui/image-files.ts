// Guardar o compartir una imagen PNG (base64 sin prefijo).
// - Android: a la galería (`modules/downloads`) o el menú de compartir. - iPhone: compartir, que trae «Guardar imagen».
// - Navegador: se descarga.
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { texts } from '@/i18n';

import { Downloads } from '../../modules/downloads';

const PNG = 'image/png';
const IS_WEB = Platform.OS === 'web';

export const CAN_SAVE_IMAGE = IS_WEB || Downloads !== null;
export const CAN_SHARE_IMAGE = !IS_WEB;

export async function saveImage(name: string, base64: string): Promise<void> {
  if (!IS_WEB) {
    await Downloads!.saveImage(name, base64);
    return;
  }
  const a = document.createElement('a');
  a.href = `data:${PNG};base64,${base64}`;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function shareImage(base64: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error(texts().backup.noShare);
  // Siempre el mismo archivo: así no se van juntando recorridos sueltos.
  const file = new File(Paths.cache, 'recorrido.png');
  file.create({ overwrite: true });
  await file.write(base64, { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: PNG, dialogTitle: texts().image.share });
}
