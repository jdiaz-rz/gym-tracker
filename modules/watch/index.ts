// Entrenos medidos por el reloj, leídos de Health Connect en Android (código propio en `android/`). Solo lee.
// `null` donde no se puede: web, iOS, Expo Go y Android 13 o anterior.
import { requireOptionalNativeModule } from 'expo';

import type { RawWorkout } from '@/domain/watch';

export type WatchPermission = 'entrenos' | 'pulso' | 'calorias' | 'distancia' | 'pasos';

type WatchModule = {
  available: boolean;
  /** Los permisos que ya dio la persona. */
  granted(): WatchPermission[];
  /** Abre la pregunta de Android. Si ya dijo que no dos veces, no sale nada. */
  ask(): Promise<unknown>;
  /** Abre Samsung Health; false si no está instalada. */
  openSamsungHealth(): boolean;
  /** Abre la pantalla de Android donde se dan y se quitan. */
  manage(): void;
  /** Los entrenos que empezaron entre esas horas, en milisegundos. */
  read(from: number, to: number): Promise<RawWorkout[]>;
};

const native = requireOptionalNativeModule<WatchModule>('Watch');

export const Watch = native?.available ? native : null;
