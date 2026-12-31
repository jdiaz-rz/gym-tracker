import { Platform, Share } from 'react-native';

/** Abre el menú de compartir con un texto, que también lo puede copiar. En la web lo copia. Falso si no se pudo. */
export async function shareText(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') await navigator.clipboard.writeText(text);
    else await Share.share({ message: text });
    return true;
  } catch {
    return false;
  }
}
