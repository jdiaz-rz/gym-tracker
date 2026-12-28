// Los widgets de Hoy, Tu semana y Tu salida para la pantalla de inicio de Android (código propio en `android/`). `null` donde no existe: web, iOS y Expo Go.
import { requireOptionalNativeModule } from 'expo';

export type WidgetId = 'hoy' | 'semana' | 'salida';

type TodayWidgetModule = {
  /** Guarda lo que muestran cada día (JSON de `src/ui/widget-sync.ts`) y vuelve a dibujar los que estén puestos. */
  update(content: string): void;
  /** Le pide al celular poner uno en la pantalla de inicio; false si no sabe hacerlo desde la app. */
  pin(which: WidgetId): boolean;
};

export const TodayWidget = requireOptionalNativeModule<TodayWidgetModule>('TodayWidget');
