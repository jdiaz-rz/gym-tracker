// Graba una salida con el GPS: iniciar, pausar, seguir y terminar. Vive fuera de las pantallas porque los puntos siguen
// llegando con la pantalla apagada. En la web usa la ubicación del navegador, solo con la pestaña abierta.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { type Fix, autoPauses } from '@/domain/auto-pause';
import { type Live, NEW_LIVE, addPoints, breakLive, rebuildLive } from '@/domain/live-track';
import { hasReached } from '@/domain/outing-reminder';
import { type Finished, type Pause, finishRecording, isPaused, movingMs, spansOf } from '@/domain/recording';
import { type OutingSportId, outingSport } from '@/domain/sports';
import { texts } from '@/i18n';
import { prepareRestAlerts } from '@/ui/rest-alerts';

import {
  announcePause,
  announceSplit,
  announceTarget,
  hideOuting,
  sayTarget,
  saySplit,
  showOuting,
} from './recorder-alerts';
import {
  type SavedRecording,
  clearRecording,
  loadPoints,
  loadRecording,
  savePause,
  savePoints,
  saveStart,
} from './recording-store';

const TASK = 'grabar-salida';
const NATIVE = Platform.OS !== 'web';
export type StartProblem = 'permiso' | 'aproximada' | 'apagado';
export type RecorderState = SavedRecording & {
  live: Live;
  /** Cuándo llegó el último punto. */
  lastAt: number | null;
  /** Ya llegó a lo que tocaba hoy: se avisa una sola vez. */
  reached: boolean;
};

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
    const lastAt = points.at(-1)?.at ?? null;
    const reached = hasReached(saved.target, live.meters, movingMs(saved.rec, lastAt ?? saved.rec.startedAt));
    set({ ...saved, live: isPaused(saved.rec) ? breakLive(live) : live, lastAt, reached });
  } else set(null);
  return state ?? null;
}

/** Los últimos puntos, para saber si se detuvo o volvió a moverse. Solo en memoria. */
let recent: Fix[] = [];

const receive = (locations: Location.LocationObject[]) =>
  inOrder(async () => {
    const now = await load();
    if (!now) return;
    const lastAt = now.lastAt ?? 0;
    const paused = isPaused(now.rec);
    // El celular puede entregar primero una ubicación vieja.
    const newest = Math.max(lastAt, recent.at(-1)?.at ?? 0);
    const fixes: Fix[] = locations
      .map(({ timestamp, coords }) => ({
        at: Math.round(timestamp),
        lat: coords.latitude,
        lon: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        altitudeError: coords.altitudeAccuracy,
        speed: coords.speed !== null && coords.speed >= 0 ? coords.speed : null,
      }))
      .filter((p) => p.at > newest);
    // Los que llegaron en pausa automática esperan aquí: si ya se movía, cuentan.
    const waiting = [...recent.filter((p) => p.at > lastAt), ...fixes];
    const auto = now.autoPause ? autoPauses(now.rec, recent, fixes) : { pauses: now.rec.pauses, recent: [] };
    recent = auto.recent;
    const rec = { ...now.rec, pauses: auto.pauses };
    for (const p of auto.pauses) if (!now.rec.pauses.includes(p)) await savePause(p);

    // Lo caminado en pausa no se guarda.
    const spans = spansOf(rec, Infinity);
    const points = waiting.filter((p) => spans.some((s) => p.at >= s.from && p.at <= s.to));
    if (!points.length && auto.pauses === now.rec.pauses) return;
    await savePoints(points);
    let live = now.live;
    for (const { from, to } of spans.slice(spansOf(now.rec, Infinity).length - (paused ? 0 : 1))) {
      const fresh = points.filter((p) => p.at >= from && p.at <= to);
      live = addPoints(live, rec, fresh, splitM(rec.sport));
      if (to !== Infinity) live = breakLive(live, movingMs(rec, to));
    }
    const at = points.at(-1)?.at ?? now.lastAt;
    const reached = now.reached || hasReached(now.target, live.meters, movingMs(rec, at ?? rec.startedAt));
    const next: RecorderState = { ...now, rec, live, lastAt: at, reached };
    set(next);
    showOuting(next);

    const arrived = reached && !now.reached && now.targetAlert;
    const split = live.splits.length > now.live.splits.length;
    // Si coincide con un kilómetro, basta con una vibración: la de haber llegado.
    if (arrived) announceTarget(now.target!, movingMs(rec, at ?? rec.startedAt) / 1000);
    else if (next.alerts && split) announceSplit(next);
    if (next.voice && split) saySplit(next);
    if (next.voice && arrived) sayTarget(now.target!);
    if (isPaused(rec) !== paused) announcePause(next);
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
  // El aviso del GPS tarda un momento en salir. Sin esto no se vería bloqueado mientras busca señal.
  setTimeout(() => state && showOuting(state), 1500);
}

async function stopUpdates() {
  watch?.remove();
  watch = null;
  if (NATIVE && (await Location.hasStartedLocationUpdatesAsync(TASK))) await Location.stopLocationUpdatesAsync(TASK);
}

/** Pide el permiso y empieza. Devuelve qué lo impide, o null si empezó. */
export async function startRecording(
  sport: OutingSportId,
  choices: Pick<SavedRecording, 'alerts' | 'autoPause' | 'voice' | 'target' | 'targetAlert'>,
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
    const saved: SavedRecording = { rec: { sport, startedAt: Date.now(), pauses: [] }, ...choices };
    await saveStart(saved);
    recent = [];
    set({ ...saved, live: NEW_LIVE, lastAt: null, reached: false });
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

/** A mano: lo que se venía mirando para la pausa automática empieza de nuevo. */
async function changePause(now: RecorderState, pause: Pause, before: Pause[], live: Live) {
  await savePause(pause);
  recent = [];
  const next = { ...now, rec: { ...now.rec, pauses: [...before, pause] }, live };
  set(next);
  showOuting(next);
}

export const pauseRecording = () =>
  inOrder(async () => {
    const now = await load();
    if (!now || isPaused(now.rec)) return;
    await changePause(now, { from: Date.now(), to: null }, now.rec.pauses, breakLive(now.live));
  });

export const resumeRecording = () =>
  inOrder(async () => {
    const now = await load();
    if (!now || !isPaused(now.rec)) return;
    const { pauses } = now.rec;
    await changePause(now, { ...pauses.at(-1)!, to: Date.now() }, pauses.slice(0, -1), now.live);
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
    hideOuting();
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
