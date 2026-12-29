// Dejar una carpeta por fuera de la copia de iCloud, en iPhone (código propio en `ios/`). En Android lo hace
// `plugins/private-photos.js`. `null` donde no está: Android, web y Expo Go.
import { requireOptionalNativeModule } from 'expo';

/** Crea la carpeta si falta y la marca. Si no se puede, falla. */
export const NoBackup = requireOptionalNativeModule<{ exclude(folder: string): Promise<void> }>('GymNoBackup');
