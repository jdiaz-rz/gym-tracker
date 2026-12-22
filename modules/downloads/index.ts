// Guardar un archivo en Descargas en Android (código propio en `android/`), sin pedir permisos ni elegir carpeta.
// `null` donde no se puede: web, iOS, Expo Go y Android 9 o anterior.
import { requireOptionalNativeModule } from 'expo';

type DownloadsModule = {
  available: boolean;
  /** Guarda el texto y devuelve el nombre con el que quedó: si ya había uno igual, Android le agrega «(1)». */
  save(name: string, mimeType: string, text: string): Promise<string>;
};

const native = requireOptionalNativeModule<DownloadsModule>('GymDownloads');

export const Downloads = native?.available ? native : null;
