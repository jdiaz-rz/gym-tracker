// Avisos del descanso: notificaciones locales programadas (llegan aunque el celular esté bloqueado)
// y vibración cuando la app está abierta. En web no hay notificaciones programadas: solo se vibra si se puede.
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform, Vibration } from 'react-native';

import { type RestTimer, WARN_BEFORE_SEC } from '@/domain/rest';
import { texts } from '@/i18n';

const NATIVE = Platform.OS !== 'web';
const CHANNEL_WARN = 'descanso-aviso';
const CHANNEL_END = 'descanso-fin';
const WARN_PATTERN = [0, 200];
const END_PATTERN = [0, 500, 200, 500, 200, 500];

let ready: Promise<boolean> | null = null;

/**
 * Prepara los avisos una sola vez: canales de Android (deben existir antes de pedir el permiso en Android 13+)
 * y permiso de notificaciones. Devuelve si se pueden mostrar avisos con la app cerrada.
 */
export function prepareRestAlerts(): Promise<boolean> {
  if (!NATIVE) return Promise.resolve(false);
  ready ??= (async () => {
    // Con la app abierta la barra y la vibración ya avisan: la notificación solo se muestra en segundo plano.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      const common = {
        importance: AndroidImportance.HIGH,
        lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
        sound: null,
        enableVibrate: true,
      };
      await Notifications.setNotificationChannelAsync(CHANNEL_WARN, {
        ...common,
        name: texts().session.rest.channelWarn,
        vibrationPattern: WARN_PATTERN,
      });
      await Notifications.setNotificationChannelAsync(CHANNEL_END, {
        ...common,
        name: texts().session.rest.done,
        vibrationPattern: END_PATTERN,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  })().catch(() => false);
  return ready;
}

async function schedule(channelId: string, title: string, body: string, inSec: number): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(inSec)),
      channelId,
    },
  });
}

/** Programa el aviso de "quedan 10 s" y el de fin. Devuelve sus ids para poder cancelarlos. */
export async function scheduleRestAlerts(timer: RestTimer, now: number): Promise<string[]> {
  if (!(await prepareRestAlerts())) return [];
  const left = (timer.endsAt - now) / 1000;
  const ids: string[] = [];
  if (left > WARN_BEFORE_SEC + 1) {
    ids.push(await schedule(CHANNEL_WARN, texts().session.rest.warn, timer.exerciseName, left - WARN_BEFORE_SEC));
  }
  if (left >= 1) {
    const r = texts().session.rest;
    ids.push(await schedule(CHANNEL_END, r.done, r.next(timer.exerciseName), left));
  }
  return ids;
}

export async function cancelRestAlerts(ids: string[]): Promise<void> {
  if (!NATIVE) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
}

/** Prueba desde Ajustes: un aviso de fin en 10 segundos, para bloquear el celular y comprobar que llega. */
export async function testRestAlert(): Promise<boolean> {
  if (!(await prepareRestAlerts())) return false;
  await schedule(CHANNEL_END, texts().session.rest.testTitle, texts().session.rest.testBody, 10);
  return true;
}

export function vibrateWarn() {
  try {
    Vibration.vibrate(WARN_PATTERN);
  } catch {}
}

export function vibrateEnd() {
  try {
    Vibration.vibrate(END_PATTERN);
  } catch {}
}
