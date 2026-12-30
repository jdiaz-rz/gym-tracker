// Los dibujos de los widgets y de la pantalla bloqueada del iPhone (código propio en `ios/`): allá solo se puede mostrar
// una imagen, no un trazo. `null` donde no está: Android, web y Expo Go.
import { requireOptionalNativeModule } from 'expo';

/** Un trazo ya en números (`pathNumbers`), relleno o con línea. Los colores, `#RRGGBB` o `#RRGGBBAA`. */
export type Layer = {
  d: number[];
  fill?: string;
  stroke?: string;
  width?: number;
  round?: boolean;
  /** En vez de un trazo: dónde está una imagen que llena todo el dibujo. */
  image?: string;
};

/** Una imagen de ese tamaño en puntos. */
export type Art = { name: string; width: number; height: number; layers: Layer[] };

export const WidgetArt = requireOptionalNativeModule<{
  /** Pinta en la carpeta las que falten (un JSON de `Art[]`) y borra las que nadie usa hace rato. */
  paint(folder: string, arts: string): Promise<void>;
}>('GymWidgetArt');
