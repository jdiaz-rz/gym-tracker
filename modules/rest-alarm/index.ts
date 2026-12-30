// Alarma del descanso, aviso de cada kilómetro y voz en Android (código propio en `android/`). `null` donde no existe: web, iOS y Expo Go.
import { requireOptionalNativeModule } from 'expo';

/** `url`: la pantalla que abre al tocarlo; vacía, solo abre la app. */
export type RestAlert = { at: number; title: string; body: string; url: string; pattern: number[] };

/** Un aviso del descanso; `before`: cuánto antes del final, en milisegundos. */
type Said = { title: string; body: string; pattern: number[] };
/** El descanso que corre, con todo lo que hace falta para seguirlo sin la app (`RestNow.kt` y el widget). */
export type RestNow = {
  endsAt: number;
  durationSec: number;
  /** La pantalla que abren los avisos. */
  url: string;
  warn: (Said & { before: number }) | null;
  end: Said | null;
  /** La cuenta que se queda a la vista. */
  live: { channel: string; label: string; title: string; body: string } | null;
  /** Lo que dice el widget mientras tanto. */
  widget: { label: string; next: string; name: string; line: string; skip: string };
};
/** Los números de la salida que se graba, para su aviso fijo. En `line`, `%s` es el tiempo, que avanza solo. */
export type LiveOuting = {
  /** Cómo se llama en los avisos del celular. */
  channel: string;
  label: string;
  amount: string;
  line: string;
  movingMs: number;
  running: boolean;
  body: string;
  /** Cuánto lleva de lo que toca hoy, de 0 a 1. */
  part?: number;
  url: string;
  /** Lo mismo en pedazos, para el widget. En pausa, `clock` va escrito en vez de `%s`. */
  widget: {
    icon: string;
    amount: string;
    unit: string;
    clock: string;
    /** El tiempo donde no cabe más, o que está en pausa. */
    small: string;
    timeUnit: string;
    pace: string;
    paceUnit: string;
    paceShort: string;
    left: string[];
    /** Lo rápido que fue cada parcial; solo los últimos. */
    splits: { label: string; list: { n: string; unit: string }[] };
  };
};

type RestAlarmModule = {
  /** Crea el canal de avisos; debe existir antes de pedir el permiso de notificaciones. */
  prepare(channelName: string): void;
  /** Pone los dos avisos (el previo puede faltar) y reemplaza los anteriores. Devuelve si la hora será exacta. */
  schedule(warn: RestAlert | null, end: RestAlert): boolean;
  /** Empieza a contar un descanso (JSON de `RestNow`) y reemplaza el anterior. */
  start(rest: string): void;
  /** Pone los números de la salida (JSON de `LiveOuting`) en el aviso fijo del GPS y en el widget. */
  outing(live: string): void;
  /** Ya no se graba: el widget vuelve a lo de siempre. */
  outingEnded(): void;
  /** El ahorro de batería está prendido y apaga el GPS con la pantalla. Falta en los APK de antes. */
  gpsSleeps?(): boolean;
  /** El descanso se cambió desde el widget. Con `endsAt` en 0, se saltó. */
  addListener(
    event: 'onRestChange',
    heard: (rest: { endsAt: number; durationSec: number }) => void,
  ): { remove(): void };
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
