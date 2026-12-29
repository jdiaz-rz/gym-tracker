// Salidas de Running, Ciclismo y otros deportes: leer lo que se escribe, ritmo, velocidad y totales. Funciones puras.
import type { Dict } from '@/i18n/es';

import { parseCount, parseLoad } from './logging';
import type { OutingSport } from './sports';

export type Outing = {
  id: string;
  sport: string;
  /** AAAA-MM-DD */
  date: string;
  durationSec: number;
  /** Metros; null si el deporte solo mide tiempo. */
  distanceM: number | null;
  /** Metros de subida; null si no se anotaron. */
  climbM: number | null;
  /** Se grabó con GPS: tiene recorrido. */
  hasPath: boolean;
  /** Metros de `distanceM` que no midió el GPS: salen del camino de otra salida y no cuentan en las marcas. */
  filledM?: number;
  /** El reloj también la midió (`unida`) o solo la midió él (`agregada`). */
  watch?: 'unida' | 'agregada';
};

export type OutingValues = Pick<Outing, 'date' | 'durationSec' | 'distanceM' | 'climbM'>;

/** Topes para atajar errores al escribir (una coma de más), no para limitar a nadie. */
export const MAX_KM = 1000;
export const MAX_CLIMB_M = 20000;
export const MAX_HOURS = 48;

/** Lo escrito en el formulario, tal cual. */
export type OutingDraft = { date: string; km: string; hours: string; minutes: string; seconds: string; climb: string };

export type OutingProblem = 'distancia' | 'tiempo' | 'subida';

/** Tiempo escrito en tres casillas, en segundos. Vacía cuenta como 0, y se pueden poner 75 minutos sin pasarlos a horas. */
export function parseDuration(hours: string, minutes: string, seconds: string): number | null {
  const parts = [hours, minutes, seconds].map((x) => (x.trim() === '' ? 0 : parseCount(x, 0)));
  if (parts.some((p) => p === null)) return null;
  const [h, m, s] = parts as number[];
  const total = h * 3600 + m * 60 + s;
  return total > 0 && total <= MAX_HOURS * 3600 ? total : null;
}

/** Lo que se guardaría, o qué falta corregir. */
export function readOuting(
  draft: OutingDraft,
  sport: OutingSport,
): { ok: true; values: OutingValues } | { ok: false; problem: OutingProblem } {
  let distanceM: number | null = null;
  if (sport.distance) {
    const km = parseLoad(draft.km);
    distanceM = km === null ? null : Math.round(km * 1000);
    if (km === null || km > MAX_KM || !distanceM) return { ok: false, problem: 'distancia' };
  }
  const durationSec = parseDuration(draft.hours, draft.minutes, draft.seconds);
  if (durationSec === null) return { ok: false, problem: 'tiempo' };
  let climbM: number | null = null;
  if (sport.climb && draft.climb.trim() !== '') {
    climbM = parseCount(draft.climb, 0);
    if (climbM === null || climbM > MAX_CLIMB_M) return { ok: false, problem: 'subida' };
  }
  return { ok: true, values: { date: draft.date, durationSec, distanceM, climbM } };
}

/** Una salida guardada, para corregirla en el formulario. */
export function draftOf(o: OutingValues, t: Dict): OutingDraft {
  const h = Math.floor(o.durationSec / 3600);
  const m = Math.floor((o.durationSec % 3600) / 60);
  const s = o.durationSec % 60;
  return {
    date: o.date,
    // Con todos sus decimales: si se redondeara, guardar sin tocar nada cambiaría la distancia.
    km: o.distanceM === null ? '' : String(o.distanceM / 1000).replace('.', t.common.decimal),
    hours: h ? String(h) : '',
    minutes: h || m ? String(m) : '',
    seconds: s ? String(s) : '',
    climb: o.climbM === null ? '' : String(o.climbM),
  };
}

const two = (n: number) => String(n).padStart(2, '0');

/** "25:30" o "1:05:20". */
export function durationText(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** "5,24 km" */
export function distanceText(meters: number, t: Dict): string {
  return `${String(Math.round(meters / 10) / 100).replace('.', t.common.decimal)} km`;
}

type Timed = Pick<Outing, 'durationSec' | 'distanceM'>;

/** Lo rápido que fue, en número y unidad. Null si el deporte no lo mide o falta la distancia. */
export function speedParts(o: Timed, sport: Pick<OutingSport, 'speed'>, t: Dict) {
  if (!sport.speed || !o.distanceM || o.durationSec <= 0) return null;
  if (sport.speed === 'ritmo') {
    const value = durationText(Math.round((o.durationSec * 1000) / o.distanceM));
    return { value, unit: 'min/km', ...t.widget.outing.pace };
  }
  const kmh = Math.round((o.distanceM / o.durationSec) * 36) / 10;
  return { value: String(kmh).replace('.', t.common.decimal), unit: 'km/h', long: 'km/h', short: 'km/h' };
}

/** "5:32 min/km" o "24,3 km/h" */
export function speedText(o: Timed, sport: Pick<OutingSport, 'speed'>, t: Dict): string | null {
  const speed = speedParts(o, sport, t);
  return speed && `${speed.value} ${speed.unit}`;
}

export type OutingTotals = { count: number; durationSec: number; distanceM: number };

export function totalsOf(outings: Pick<Outing, 'durationSec' | 'distanceM'>[]): OutingTotals {
  return {
    count: outings.length,
    durationSec: outings.reduce((n, o) => n + o.durationSec, 0),
    distanceM: outings.reduce((n, o) => n + (o.distanceM ?? 0), 0),
  };
}
