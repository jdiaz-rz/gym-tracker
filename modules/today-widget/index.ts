// Widget de Hoy para la pantalla de inicio de Android (código propio en `android/`). `null` donde no existe: web, iOS y Expo Go.
import { requireOptionalNativeModule } from 'expo';

type TodayWidgetModule = {
  /** Guarda lo que muestra cada día (JSON de `WidgetContent`) y vuelve a dibujar los que estén puestos. */
  update(content: string): void;
};

export const TodayWidget = requireOptionalNativeModule<TodayWidgetModule>('TodayWidget');
