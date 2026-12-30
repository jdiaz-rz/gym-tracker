// Guardar un archivo en Descargas, o una imagen en la galería, en Android (código propio en `android/`), sin pedir permisos ni elegir carpeta.
// `null` donde no se puede: web, iOS, Expo Go y Android 9 o anterior.
import { requireOptionalNativeModule } from 'expo';

type DownloadsModule = {
  available: boolean;
  /** Guarda el texto y devuelve el nombre con el que quedó: si ya había uno igual, Android le agrega «(1)». */
  save(name: string, mimeType: string, text: string): Promise<string>;
  /** Guarda la copia automática en Descargas/Fortka, en lugar de la del mismo día, y deja solo las de los últimos `keep` días; con 0, solo la nueva. */
  saveAuto(name: string, text: string, keep: number): Promise<string>;
  /** Borra las copias automáticas que guardó esta app y dice cuántas eran. */
  eraseAuto(): Promise<number>;
  /** Guarda un PNG (base64 sin prefijo) en la galería, en la carpeta Fortka. */
  saveImage(name: string, base64: string): Promise<string>;
};

const native = requireOptionalNativeModule<DownloadsModule>('GymDownloads');

export const Downloads = native?.available ? native : null;
