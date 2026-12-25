// Graba una salida con el GPS: iniciar, pausar, seguir y terminar. Vive fuera de las pantallas porque los puntos siguen
// llegando con la pantalla apagada. En la web usa la ubicación del navegador, solo con la pestaña abierta.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform, Vibration } from 'react-native';

import { type Live, NEW_LIVE, addPoints, breakLive, lastSplitSec, rebuildLive } from '@/domain/live-track';
import { type PlanAmount, amountText } from '@/domain/outing-plan';
import { justReached } from '@/domain/outing-reminder';
import { durationText, speedText } from '@/domain/outings';
import {
  type Finished,
  type GpsPoint,
  type Recording,
  finishRecording,
  isPaused,
  movingMs,
  spansOf,
} from '@/domain/recording';
import { type OutingSportId, outingSport } from '@/domain/sports';
import { texts } from '@/i18n';
import { prepareRestAlerts } from '@/ui/rest-alerts';

import { RestAlarm } from '../../modules/rest-alarm';
import {
  type SavedRecording,
  clearRecording,
  loadPoints,
  loadRecording,
  savePause,
  savePoints,
  saveResume,
  saveStart,
} from './recording-store';

const TASK = 'grabar-salida';
const NATIVE = Platform.OS !== 'web';
const SPLIT_PATTERN = [0, 350, 150, 350];
/** Más larga, para distinguirla de la de cada kilómetro. */
const TARGET_PATTERN = [0, 600, 200, 600, 200, 600];

export type StartProblem = 'permiso' | 'aproximada' | 'apagado';
export type RecorderState = SavedRecording & { live: Live; /** Cuándo llegó el último punto. */ lastAt: number | null };

/** undefined: todavía no se ha leído si había algo grabándose. */
let state: RecorderState | null | undefined;
const listeners = new Set<() => void>();
function set(next: RecorderState | null) {
  state = next;
  for (const l of listeners) l();
}

/** Todo lo que cambia la grabación va en fila: los puntos llegan mientras se toca pausar o terminar. */
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(work: () => Promise<T>): Promise<T> {
  const done = queue.then(work);
  queue = done.catch(() => undefined);
  return done;
}

const splitM = (sport: OutingSportId) => outingSport(sport)!.splitM;

async function load(): Promise<RecorderState | null> {
  if (state !== undefined) return state;
  const saved = await loadRecording();
  if (saved) {
    const points = await loadPoints();
    const live = rebuildLive(saved.rec, points, Date.now(), splitM(saved.rec.sport));
    set({ ...saved, live: isPaused(saved.rec) ? breakLive(live) : live, lastAt: points.at(-1)?.at ?? null });
  } else set(null);
  return state ?? null;
}

function announce(title: string, body: string, pattern: number[]) {
  if (RestAlarm) RestAlarm.announce(texts().record.alert.channel, { at: 0, title, body, url: 'gym://grabar', pattern });
  else {
    try {
      Vibration.vibrate(pattern);
    } catch {}
  }
}

/** Llegó a lo que tocaba hoy. Sigue grabando. */
function announceTarget(target: PlanAmount) {
  const t = texts();
  announce(t.plan.live.alert(amountText(target, t)), t.plan.live.alertBody, TARGET_PATTERN);
}

function announceSplit({ rec, live }: RecorderState) {
  const sport = outingSport(rec.sport)!;
  const sec = lastSplitSec(live) ?? 0;
  const t = texts();
  const k = t.record.alert;
  const speed = speedText({ durationSec: sec, distanceM: sport.splitM }, sport, t);
  const title = k.title((live.splits.length * sport.splitM) / 1000);
  const body = speed ? `${durationText(sec)}, ${speed}` : durationText(sec);
  announce(title, body, SPLIT_PATTERN);
}

const receive = (locations: Location.LocationObject[]) =>
  inOrder(async () => {
    const now = await load();
    if (!now) return;
    const spans = spansOf(now.rec, Infinity);
    const points: GpsPoint[] = locations
      .map(({ timestamp, coords }) => ({
        at: Math.round(timestamp),
        lat: coords.latitude,
        lon: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        altitudeError: coords.altitudeAccuracy,
      }))
      // El celular puede entregar primero una ubicación vieja; y lo caminado en pausa no se guarda.
      .filter((p) => p.at > (now.lastAt ?? 0) && spans.some((s) => p.at >= s.from && p.at <= s.to));
    if (!points.length) return;
    await savePoints(points);
    const last = spans.at(-1)!;
    const fresh = isPaused(now.rec) ? [] : points.filter((p) => p.at >= last.from);
    const live = addPoints(now.live, now.rec, fresh, splitM(now.rec.sport));
    const next = { ...now, live, lastAt: points.at(-1)!.at };
    set(next);
    // Si coincide con un kilómetro, basta con un aviso: el de haber llegado.
    const reached = justReached(
      now.target,
      { meters: now.live.meters, ms: movingMs(now.rec, now.lastAt ?? now.rec.startedAt) },
      { meters: live.meters, ms: movingMs(now.rec, next.lastAt) },
    );
    if (reached) announceTarget(now.target!);
    else if (next.alerts && live.splits.length > now.live.splits.length) announceSplit(next);
  });

// Android entrega los puntos aquí aunque la pantalla esté apagada; por eso se define al abrir la app y no en la pantalla.
if (NATIVE) {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (!error && data) await receive(data.locations);
  });
}

let watch: Location.LocationSubscription | null = null;

async function startUpdates() {
  if (!NATIVE) {
    watch ??= await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation }, (l) => receive([l]));
    return;
  }
  const { title, body } = texts().record.notice;
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 1000,
    distanceInterval: 0,
    // Con la pantalla apagada los entrega de a varios: gasta menos y no se pierde ninguno.
    deferredUpdatesInterval: 5000,
    foregroundService: { notificationTitle: title, notificationBody: body },
  });
}

async function stopUpdates() {
  watch?.remove();
  watch = null;
  if (NATIVE && (await Location.hasStartedLocationUpdatesAsync(TASK))) await Location.stopLocationUpdatesAsync(TASK);
}

/** Pide el permiso y empieza. Devuelve qué lo impide, o null si empezó. */
export async function startRecording(
  sport: OutingSportId,
  alerts: boolean,
  target: PlanAmount | null,
): Promise<StartProblem | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return 'permiso';
  if (permission.android?.accuracy === 'coarse') return 'aproximada';
  if (!(await Location.hasServicesEnabledAsync())) return 'apagado';
  // El mismo permiso de los avisos del descanso: sin él, el aviso fijo no se ve.
  await prepareRestAlerts();
  return inOrder(async () => {
    // Un doble toque no borra lo que ya empezó.
    if (await load()) return null;
    const saved: SavedRecording = { rec: { sport, startedAt: Date.now(), pauses: [] }, alerts, target };
    await saveStart(saved);
    set({ ...saved, live: NEW_LIVE, lastAt: null });
    try {
      await startUpdates();
    } catch (e) {
      await clearRecording();
      set(null);
      throw e;
    }
    return null;
  });
}

const changePauses = (now: RecorderState, pauses: Recording['pauses'], live: Live) =>
  set({ ...now, rec: { ...now.rec, pauses }, live });

export const pauseRecording = () =>
  inOrder(async () => {
    const now = await load();
    if (!now || isPaused(now.rec)) return;
    const from = Date.now();
    await savePause(from);
    changePauses(now, [...now.rec.pauses, { from, to: null }], breakLive(now.live));
  });

export const resumeRecording = () =>
  inOrder(async () => {
    const now = await load();
    if (!now || !isPaused(now.rec)) return;
    const to = Date.now();
    await saveResume(to);
    changePauses(
      now,
      now.rec.pauses.map((p) => (p.to === null ? { ...p, to } : p)),
      now.live,
    );
  });

/** Lo que quedaría guardado si se termina ahora. No borra ni detiene nada: eso lo hace `endRecording`. */
export const measureRecording = () =>
  inOrder(async (): Promise<(Finished & { sport: OutingSportId; startedAt: number }) | null> => {
    const now = await load();
    if (!now) return null;
    const { sport, startedAt } = now.rec;
    const done = finishRecording(now.rec, await loadPoints(), Date.now());
    return { ...done, climbM: outingSport(sport)!.climb ? done.climbM : null, sport, startedAt };
  });

/** Apaga el GPS y vacía la grabación, después de guardarla o para descartarla. */
export const endRecording = () =>
  inOrder(async () => {
    await stopUpdates();
    await clearRecording();
    set(null);
  });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const current = () => state;

let checked = false;
/** La grabación en curso; null si no hay y undefined mientras se averigua. */
export function useRecording(): RecorderState | null | undefined {
  const value = useSyncExternalStore(subscribe, current, current);
  useEffect(() => {
    if (checked) return;
    checked = true;
    // Si la app se cerró a mitad de una salida, al volver se enciende otra vez el GPS.
    inOrder(async () => {
      if (await load()) await startUpdates();
    }).catch(() => undefined);
  }, []);
  return value;
}
