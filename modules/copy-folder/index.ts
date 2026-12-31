// La carpeta donde el iPhone guarda la copia automática: la persona la elige una vez (código propio en `ios/`).
import { requireOptionalNativeModule } from 'expo';

export type PickedFolder = {
  /** El permiso sobre la carpeta, que sigue sirviendo al volver a abrir la app. */
  bookmark: string;
  name: string;
  /** Dónde está, para saber si se vuelve a elegir la misma. */
  path: string;
  /** Está en iCloud Drive. */
  cloud: boolean;
  /** Es todo iCloud Drive o todo «En mi iPhone», que por dentro se llaman distinto. */
  root: boolean;
};

type CopyFolderModule = {
  /** Abre la lista de carpetas; null si se cancela. */
  pick(): Promise<PickedFolder | null>;
  /** Qué archivos hay en su carpeta Fortka, y el permiso renovado si ya estaba viejo. */
  list(bookmark: string): Promise<{ names: string[]; bookmark: string }>;
  /** Escribe el archivo entero, o deja el que había. */
  write(bookmark: string, name: string, text: string): Promise<void>;
  /** Los que ya no están no son un error. */
  remove(bookmark: string, names: string[]): Promise<void>;
  /** Ya no hace falta seguir despierta por fuera de la app. */
  rest(): void;
};

export const CopyFolder = requireOptionalNativeModule<CopyFolderModule>('GymCopyFolder');
