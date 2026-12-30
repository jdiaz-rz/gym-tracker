// Avisos del descanso fuera de la app y vibración con la app abierta. En Android los da nuestra alarma (`modules/rest-alarm`):
// llega a la hora exacta y vibra aunque el celular esté en silencio. En iOS y Expo Go, notificaciones programadas; en web
// no hay avisos con la app cerrada.
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Linking, Platform, Vibration } from 'react-native';

import { type NextSet, type RestTimer, WARN_BEFORE_SEC, sheetOf } from '@/domain/rest';
import { endText, liveText, warnText } from '@/domain/rest-notice';
import { texts } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import type { Dict } from '@/i18n/es';
import { vibrate } from '@/ui/vibrate';

import { RestAlarm, type RestNow } from '../../modules/rest-alarm';

const NATIVE = Platform.OS !== 'web';
const CHANNEL_WARN = 'descanso-aviso';
const CHANNEL_END = 'descanso-fin';
const WARN_PATTERN = [0, 200];
/** Unos 4 segundos: con uno más corto no se alcanzaba a sentir. */
const END_PATTERN = [0, 800, 250, 800, 250, 800, 250, 800];
const END_MS = END_PATTERN.reduce((a, b) => a + b, 0);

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
    if (RestAlarm) {
      RestAlarm.prepare(texts().session.rest.channel);
    } else if (Platform.OS === 'android') {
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

/** «no»: se puede pedir otra vez. «bloqueado»: solo desde los ajustes del celular. */
export type Permission = 'si' | 'no' | 'bloqueado';

export async function readPermission(): Promise<Permission> {
  if (!NATIVE) return 'no';
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  return granted ? 'si' : canAskAgain ? 'no' : 'bloqueado';
}

/** Pide el permiso o, si el celular ya no deja pedirlo, abre los ajustes de la app. */
export async function allowAlerts(): Promise<Permission> {
  await prepareRestAlerts();
  const now = await readPermission();
  if (now !== 'no') {
    if (now === 'bloqueado') await Linking.openSettings();
    return now;
  }
  await Notifications.requestPermissionsAsync();
  // Que el próximo descanso lo vuelva a mirar.
  ready = null;
  return readPermission();
}

async function schedule(channelId: string, title: string, body: string, inSec: number): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    // En iPhone, sin sonido tampoco vibra. En Android eso lo dice el canal.
    content: IPHONE ? { title, body, sound: true } : { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(inSec)),
      channelId,
    },
  });
}

/** "Press de banca · serie 2 de 4", o que ya no queda nada. */
export function nextText(next: NextSet | null, t: Dict): string {
  const r = t.session.rest;
  return next ? r.next(next.exerciseName, next.set, next.of) : r.allDone;
}

/** Cuáles se escogieron en Ajustes. */
export type RestAlertsOn = { warn: boolean; end: boolean; live: boolean };

/**
 * Programa el aviso de "quedan 10 s" y el de fin. Devuelve los ids de las notificaciones para poder cancelarlas.
 * `isCurrent`: si el descanso ya cambió mientras se pedía el permiso, no se programa nada.
 */
export async function scheduleRestAlerts(
  timer: RestTimer,
  isCurrent: () => boolean,
  on: RestAlertsOn,
): Promise<string[]> {
  const allowed = await prepareRestAlerts();
  if (!isCurrent()) return [];
  const t = texts();
  const warn = on.warn ? warnText(timer.next, t) : null;
  const end = on.end ? endText(timer.next, t) : null;
  if (RestAlarm) {
    // Sin permiso de notificaciones igual vibra. Al tocar el aviso se abre el ejercicio que sigue.
    const url = `gym://sesion/${encodeURIComponent(sheetOf(timer))}`;
    const r = t.session.rest;
    const { next } = timer;
    const rest: RestNow = {
      endsAt: timer.endsAt,
      durationSec: timer.durationSec,
      url,
      warn: warn && { ...warn, pattern: WARN_PATTERN, before: WARN_BEFORE_SEC * 1000 },
      end: end && { ...end, pattern: END_PATTERN },
      live: on.live ? { ...liveText(next, t), channel: r.channelLive, label: r.title } : null,
      widget: {
        label: t.widget.resting,
        next: next ? r.nextLabel.replace(':', '') : '',
        name: next?.exerciseName ?? r.allDone,
        line: next ? `${next.exerciseName}, ${r.nextSet(next.set, next.of)}` : r.allDone,
        skip: r.skipShort,
      },
    };
    RestAlarm.start(JSON.stringify(rest));
    return [];
  }
  if (!allowed) return [];
  // Se cuenta desde aquí: la primera vez se espera a que la persona responda el permiso, y llegarían tarde.
  const left = (timer.endsAt - Date.now()) / 1000;
  const ids: string[] = [];
  if (warn && left > WARN_BEFORE_SEC + 1)
    ids.push(await schedule(CHANNEL_WARN, warn.title, warn.body, left - WARN_BEFORE_SEC));
  if (end && left >= 1) ids.push(await schedule(CHANNEL_END, end.title, end.body, left));
  return ids;
}

/** El widget puede alargar, acortar o saltar el descanso sin abrir la app. Con `endsAt` en 0, se saltó. */
export function onRestChange(heard: (rest: { endsAt: number; durationSec: number }) => void): () => void {
  const sub = RestAlarm?.addListener('onRestChange', heard);
  return () => sub?.remove();
}

export async function cancelRestAlerts(ids: string[]): Promise<void> {
  hushEnd();
  if (!NATIVE) return;
  RestAlarm?.cancel();
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
}

/** Prueba desde Ajustes: un aviso de fin en 10 segundos, para bloquear el celular y comprobar que llega. */
export async function testRestAlert(): Promise<boolean> {
  if (!(await prepareRestAlerts())) return false;
  const { title, body } = endText(texts().settings.alerts.sample, texts());
  if (RestAlarm) RestAlarm.schedule(null, { at: Date.now() + 10_000, title, body, url: '', pattern: END_PATTERN });
  else await schedule(CHANNEL_END, title, body, 10);
  return true;
}

/** Vibra ya mismo, aunque el celular esté en silencio. En la web no hace nada. */
export function buzz(pattern: number[]) {
  if (!NATIVE) return;
  try {
    if (RestAlarm) RestAlarm.buzz(pattern);
    else vibrate(pattern);
  } catch {}
}

export function vibrateWarn() {
  vibrate(WARN_PATTERN);
}

let endUntil = 0;

export function vibrateEnd() {
  vibrate(END_PATTERN);
  endUntil = Date.now() + END_MS;
}

/** Al cerrar el aviso o empezar otro descanso deja de vibrar; si vibra por otra cosa, no se toca. */
function hushEnd() {
  if (Date.now() >= endUntil) return;
  endUntil = 0;
  try {
    Vibration.cancel();
  } catch {}
}
