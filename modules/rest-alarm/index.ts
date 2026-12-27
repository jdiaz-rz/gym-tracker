// Alarma del descanso, aviso de cada kilómetro y voz en Android (código propio en `android/`). `null` donde no existe: web, iOS y Expo Go.
import { requireOptionalNativeModule } from 'expo';

/** `url`: la pantalla que abre al tocarlo; vacía, solo abre la app. */
export type RestAlert = { at: number; title: string; body: string; url: string; pattern: number[] };

type RestAlarmModule = {
  /** Crea el canal de avisos; debe existir antes de pedir el permiso de notificaciones. */
  prepare(channelName: string): void;
  /** Pone los dos avisos (el previo puede faltar) y reemplaza los anteriores. Devuelve si la hora será exacta. */
  schedule(warn: RestAlert | null, end: RestAlert): boolean;
  /** Avisa ya mismo, sin tocar los del descanso: vibra siempre y, con la app fuera de pantalla, muestra la notificación. */
  announce(channelName: string, alert: RestAlert): void;
  /** Solo vibra, también con la pantalla apagada. */
  buzz(pattern: number[]): void;
  /** Lo dice con la voz del celular, bajando la música mientras habla. Devuelve si tiene una voz en ese idioma. */
  say(text: string, language: string): Promise<boolean>;
  /** Quita los avisos pendientes y el que esté a la vista. */
  cancel(): void;
};

export const RestAlarm = requireOptionalNativeModule<RestAlarmModule>('RestAlarm');
