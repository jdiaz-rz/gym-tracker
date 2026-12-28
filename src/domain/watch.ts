// Los entrenos que midió el reloj, tal como los entrega Health Connect, y cuáles sirven aquí. Funciones puras.
import type { OutingSportId } from './sports';

/** Desde cuándo, hasta cuándo (milisegundos) y cuánto. */
export type Part = [from: number, to: number, value: number];

export type RawWorkout = {
  id: string;
  /** La app que lo anotó. */
  origin: string;
  /** El número con que Android dice qué ejercicio es (`ExerciseSessionType`). */
  type: number;
  startedAt: number;
  endedAt: number;
  hasRoute: boolean;
  avgBpm: number | null;
  maxBpm: number | null;
  kcal: Part[];
  /** Metros. */
  distance: Part[];
  steps: Part[];
};

export type WatchKind = 'gym' | OutingSportId;

export type WatchWorkout = {
  id: string;
  kind: WatchKind;
  startedAt: number;
  endedAt: number;
  avgBpm: number | null;
  maxBpm: number | null;
  kcal: number | null;
  distanceM: number | null;
  /** Solo a pie. */
  steps: number | null;
  hasRoute: boolean;
};

const KINDS: Partial<Record<number, WatchKind>> = {
  45: 'gym', // fuerza
  55: 'gym', // levantar pesas
  33: 'running',
  34: 'running', // en trotadora
  53: 'caminata',
  21: 'caminata', // senderismo
  4: 'ciclismo',
};
/** «Desconocido» y «entrenamiento». Samsung manda así los «aparatos de musculatura» del reloj. */
const UNNAMED = [0, 58];
/** Las series se pueden anotar un rato después de parar el reloj. */
const LATE_MS = 3 * 60 * 60 * 1000;
/** El reloj del que se habló al hacer esto: si dos apps anotaron lo mismo, vale lo suyo. */
const SAMSUNG = 'com.sec.android.app.shealth';
/** Menos que esto (milisegundos) fue empezar sin querer. */
const MIN_MS = 60_000;
/** Un pulso fuera de aquí es un error del sensor. */
const BPM = { min: 30, max: 240 };

/** Milisegundos que comparten dos ratos. */
export const shared = (a: { startedAt: number; endedAt: number }, b: { startedAt: number; endedAt: number }) =>
  Math.min(a.endedAt, b.endedAt) - Math.max(a.startedAt, b.startedAt);

/**
 * Cuánto hubo en el rato del entreno, o null si no se midió. Puede venir en un solo registro que lo cubre todo, en
 * muchos pequeños o de las dos formas a la vez: si hay uno completo, sumar los otros contaría doble.
 */
export function amountIn(w: Pick<RawWorkout, 'startedAt' | 'endedAt'>, parts: Part[]): number | null {
  const length = w.endedAt - w.startedAt;
  const inside = parts.map(([from, to, value]) => {
    const common = shared(w, { startedAt: from, endedAt: to });
    return { common, length: Math.max(1, to - from), value };
  });
  const whole = inside.filter((p) => p.common >= length * 0.9 && p.length <= length * 1.1);
  const total = whole.length
    ? Math.max(...whole.map((p) => p.value))
    : // Uno de todo el día no dice nada de este rato.
      inside
        .filter((p) => p.common > 0 && p.length <= length)
        .reduce((sum, p) => sum + (p.value * Math.min(p.common, p.length)) / p.length, 0);
  return total > 0 ? Math.round(total) : null;
}

const beats = (bpm: number | null) => (bpm !== null && bpm >= BPM.min && bpm <= BPM.max ? Math.round(bpm) : null);

/** Cuál de dos que anotaron lo mismo es mejor: el de Samsung, el que trae pulso y el más largo, en ese orden. */
const better = (a: RawWorkout, b: RawWorkout) =>
  Number(b.origin === SAMSUNG) - Number(a.origin === SAMSUNG) ||
  Number(b.avgBpm !== null) - Number(a.avgBpm !== null) ||
  b.endedAt - b.startedAt - (a.endedAt - a.startedAt);

/**
 * Los que sirven aquí, del más viejo al más nuevo: los de los deportes de la app, los de pesas y cualquier otro en el
 * que se estaban anotando series (`setTimes`), porque el reloj puede llamar de otra forma a un entreno en el gimnasio.
 */
const kindOf = (w: RawWorkout, setTimes: number[]): WatchKind | null => {
  // El reloj no dijo qué era: también vale si las series se anotaron un rato después.
  const until = w.endedAt + (UNNAMED.includes(w.type) ? LATE_MS : 0);
  return KINDS[w.type] ?? (setTimes.some((at) => at >= w.startedAt && at <= until) ? 'gym' : null);
};

export type UnusedWorkout = Pick<RawWorkout, 'id' | 'type' | 'startedAt' | 'endedAt'> & {
  /** Si es un deporte de la app; solo falla por corto. */
  kind: WatchKind | null;
  /** `sin_nombre`: el reloj no dijo qué ejercicio era. */
  why: 'corto' | 'otro' | 'sin_nombre';
};

/** Los que llegaron y no se usan, el más nuevo primero: para decirlo en vez de callarlo. */
export const unusedWorkouts = (raw: RawWorkout[], setTimes: number[]): UnusedWorkout[] =>
  raw
    .flatMap(({ id, type, startedAt, endedAt }, i): UnusedWorkout[] => {
      const kind = kindOf(raw[i], setTimes);
      const why = endedAt - startedAt < MIN_MS ? 'corto' : kind ? null : UNNAMED.includes(type) ? 'sin_nombre' : 'otro';
      return why ? [{ id, type, kind, startedAt, endedAt, why }] : [];
    })
    .sort((a, b) => b.startedAt - a.startedAt);

export function usefulWorkouts(raw: RawWorkout[], setTimes: number[]): WatchWorkout[] {
  const kept: { w: RawWorkout; kind: WatchKind }[] = [];
  for (const w of [...raw].sort(better)) {
    const kind = kindOf(w, setTimes);
    const length = w.endedAt - w.startedAt;
    if (!kind || length < MIN_MS) continue;
    // Más de la mitad del corto en el mismo rato: es el mismo entreno anotado por dos apps.
    const same = kept.some(({ w: k }) => shared(k, w) > Math.min(length, k.endedAt - k.startedAt) / 2);
    if (!same) kept.push({ w, kind });
  }
  return kept
    .sort((a, b) => a.w.startedAt - b.w.startedAt)
    .map(({ w, kind }) => ({
      id: w.id,
      kind,
      startedAt: w.startedAt,
      endedAt: w.endedAt,
      avgBpm: beats(w.avgBpm),
      maxBpm: beats(w.maxBpm),
      kcal: amountIn(w, w.kcal),
      distanceM: kind === 'gym' ? null : amountIn(w, w.distance),
      steps: kind === 'running' || kind === 'caminata' ? amountIn(w, w.steps) : null,
      hasRoute: w.hasRoute,
    }));
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Lo de antes de dar el permiso: Android no deja ver más atrás. */
const FIRST_DAYS = 30;
/** El pulso puede llegar días después que el entreno: lo reciente siempre se vuelve a mirar. */
const RECENT_DAYS = 7;

/** Desde cuándo buscar. `last`: el más nuevo que ya está guardado. */
export const searchFrom = (now: number, last: number | null): number =>
  Math.max(now - FIRST_DAYS * DAY_MS, last === null ? 0 : Math.min(last, now - RECENT_DAYS * DAY_MS));

/** Las series pueden empezar poco antes de prender el reloj. */
const EARLY_MS = 15 * 60 * 1000;

/** Entre qué horas buscar los que podrían ser del entreno de esas series; null sin series. */
export const gymSearch = (setTimes: number[]): { from: number; to: number } | null =>
  setTimes.length ? { from: Math.min(...setTimes) - LATE_MS, to: Math.max(...setTimes) + EARLY_MS } : null;

export type Measured = {
  startedAt: number;
  endedAt: number;
  /** Con el reloj andando: si se paró a mitad, sin ese hueco. */
  minutes: number;
  avgBpm: number | null;
  maxBpm: number | null;
  kcal: number | null;
};

/**
 * Lo que midió el reloj del entreno con esas series, o null. Si en alguno se estaban anotando series, son esos; si no,
 * el más cercano que terminó antes de anotarlas. Varios (el reloj se paró y se volvió a prender) se suman.
 */
export function gymOnWatch(workouts: WatchWorkout[], setTimes: number[]): Measured | null {
  const gym = workouts.filter((w) => w.kind === 'gym').sort((a, b) => a.startedAt - b.startedAt);
  const during = gym.filter((w) => setTimes.some((at) => at >= w.startedAt - EARLY_MS && at <= w.endedAt));
  const before = gym.filter((w) => setTimes.some((at) => at > w.endedAt && at - w.endedAt <= LATE_MS));
  const mine = during.length ? during : before.slice(-1);
  return mine.length ? sumUp(mine) : null;
}

/** Lo de varios seguidos, como uno solo. */
export function sumUp(mine: WatchWorkout[]): Measured {
  const sum = (list: number[]) => list.reduce((n, x) => n + x, 0);
  const length = (w: WatchWorkout) => w.endedAt - w.startedAt;
  const beating = mine.filter((w) => w.avgBpm !== null);
  const kcal = mine.flatMap((w) => w.kcal ?? []);
  const highest = mine.flatMap((w) => w.maxBpm ?? []);
  return {
    startedAt: Math.min(...mine.map((w) => w.startedAt)),
    endedAt: Math.max(...mine.map((w) => w.endedAt)),
    minutes: Math.round(sum(mine.map(length)) / 60_000),
    avgBpm: beating.length
      ? Math.round(sum(beating.map((w) => w.avgBpm! * length(w))) / sum(beating.map(length)))
      : null,
    maxBpm: highest.length ? Math.max(...highest) : null,
    kcal: kcal.length ? sum(kcal) : null,
  };
}
