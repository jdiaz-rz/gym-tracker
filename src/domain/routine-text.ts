// Rutina escrita como texto (la que devuelve una IA): una línea RUTINA, líneas DÍA y una línea por ejercicio
// "Ejercicio | series | repeticiones | esfuerzo | descanso | nota". Funciones puras, sin base de datos.
// Se tolera lo que suelen agregar las IA: viñetas, números, negritas, tablas y texto de más.
import { normalize } from './catalog';
import { type Effort, WEEKDAYS, type Weekday } from './routine';
import { TIME_DEFAULTS } from './timed';

/** Datos que faltaban o no se entendieron y se rellenaron con un valor normal. */
export type Filled = 'sets' | 'reps' | 'effort' | 'rest';

export type TextExercise = {
  line: number;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  /** La misma casilla leída como segundos, por si el ejercicio se mide por tiempo. */
  time: [number, number] | null;
  effort: Effort;
  /** Tiempo fijo en segundos; null = el descanso normal de la persona. */
  restSec: number | null;
  note: string;
  /** Va en biserie con el ejercicio anterior (la línea empezaba con +). */
  withPrevious: boolean;
  filled: Filled[];
};

export type TextDay = {
  line: number;
  name: string;
  weekday: Weekday;
  /** El día de la semana no venía, no se entendió o ya estaba ocupado: se puso el siguiente libre. */
  movedFrom: 'none' | 'missing' | 'taken';
  exercises: TextExercise[];
};

export type TextRoutine = { name: string | null; days: TextDay[]; skipped: { line: number; text: string }[] };

export const DEFAULTS = {
  sets: 3,
  reps: [8, 12] as const,
  effort: { kind: 'reserva', min: 1, max: 2 } as Effort,
};

const WEEKDAY_WORDS: Record<string, Weekday> = {
  lunes: 1,
  lun: 1,
  monday: 1,
  mon: 1,
  martes: 2,
  mar: 2,
  tuesday: 2,
  tue: 2,
  tues: 2,
  miercoles: 3,
  mie: 3,
  wednesday: 3,
  wed: 3,
  jueves: 4,
  jue: 4,
  thursday: 4,
  thu: 4,
  thurs: 4,
  viernes: 5,
  vie: 5,
  friday: 5,
  fri: 5,
  sabado: 6,
  sab: 6,
  saturday: 6,
  sat: 6,
  domingo: 7,
  dom: 7,
  sunday: 7,
  sun: 7,
};

const RANGE = /(\d+(?:[.,]\d+)?)\s*(?:-|–|—|a|to|al)\s*(\d+(?:[.,]\d+)?)/;
const num = (s: string) => Number(s.replace(',', '.'));

/** Quita adornos de una línea: viñetas, números de lista, negritas, encabezados y bordes de tabla. */
function clean(raw: string): string {
  let s = raw.replace(/\*\*|__|`/g, '').trim();
  s = s.replace(/^#+\s*/, '');
  s = s.replace(/^\|/, '').replace(/\|$/, '').trim();
  s = s.replace(/^(?:[-*•·]|\d+[.)])\s+/, '');
  return s.trim();
}

function weekdayOf(text: string): Weekday | null {
  const w = normalize(text)
    .replace(/[^a-z0-9 ]/g, ' ')
    .trim();
  const first = w.split(/\s+/)[0] ?? '';
  if (first in WEEKDAY_WORDS) return WEEKDAY_WORDS[first];
  const n = /^(?:dia|day)?\s*(\d)$/.exec(w)?.[1];
  return n && Number(n) >= 1 && Number(n) <= 7 ? (Number(n) as Weekday) : null;
}

function parseSets(s: string | undefined): number | null {
  const n = s ? /\d+/.exec(s)?.[0] : undefined;
  return n && Number(n) >= 1 && Number(n) <= 20 ? Number(n) : null;
}

function parseReps(s: string | undefined): [number, number] | null {
  if (!s) return null;
  const r = RANGE.exec(s);
  const [a, b] = r ? [num(r[1]), num(r[2])] : [num(/\d+/.exec(s)?.[0] ?? 'x'), num(/\d+/.exec(s)?.[0] ?? 'x')];
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b > 100) return null;
  return a <= b ? [a, b] : [b, a];
}

const SECONDS = /\d\s*(?:s|seg|segs|segundos?|sec|secs|seconds?|")(?![a-z])/;
const MINUTES = /\d\s*(?:m|min|mins|minutos?|minutes?|')(?![a-z])/;

/**
 * "30-60 s", "1 min", "0:45-1:15" → segundos. `sure`: dice que es tiempo; un número solo ("30-60") puede ser
 * repeticiones, y vale como segundos desde 10.
 */
function parseTime(s: string | undefined): { range: [number, number]; sure: boolean } | null {
  if (!s) return null;
  const t = normalize(s);
  const clocks = [...t.matchAll(/(\d+):(\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
  const sure = clocks.length > 0 || SECONDS.test(t) || MINUTES.test(t);
  let [a, b] = [clocks[0], clocks[1] ?? clocks[0]];
  if (!clocks.length) {
    const r = RANGE.exec(t);
    const single = /\d+(?:[.,]\d+)?/.exec(t)?.[0];
    if (!r && !single) return null;
    const k = MINUTES.test(t) && !SECONDS.test(t) ? 60 : 1;
    [a, b] = (r ? [num(r[1]), num(r[2])] : [num(single!), num(single!)]).map((n) => Math.round(n * k));
  }
  if (Math.min(a, b) < (sure ? 1 : 10) || Math.max(a, b) > 3600) return null;
  return { range: a <= b ? [a, b] : [b, a], sure };
}

function parseEffort(s: string | undefined): Effort | null {
  if (!s) return null;
  const t = normalize(s);
  if (/fallo|failure|fail/.test(t)) return { kind: 'fallo' };
  if (!/reserv|rir|\br\s*\d/.test(t)) return null;
  const r = RANGE.exec(t);
  const [a, b] = r ? [num(r[1]), num(r[2])] : [num(/\d+/.exec(t)?.[0] ?? 'x'), num(/\d+/.exec(t)?.[0] ?? 'x')];
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b > 5) return null;
  return { kind: 'reserva', min: Math.min(a, b), max: Math.max(a, b) };
}

/** "2 min", "90 s", "1:30", "1,5 min" → segundos. De un rango ("2-3 min") se toma el menor. */
function parseRest(s: string | undefined): number | null {
  if (!s) return null;
  const t = normalize(s);
  const clock = /(\d+):(\d{2})/.exec(t);
  if (clock) {
    const sec = Number(clock[1]) * 60 + Number(clock[2]);
    return sec > 0 ? sec : null;
  }
  const r = RANGE.exec(t);
  const single = /(\d+(?:[.,]\d+)?)/.exec(t)?.[1];
  if (!r && !single) return null;
  const [a, b] = r ? [num(r[1]), num(r[2])] : [num(single!), num(single!)];
  const seconds = /\bs\b|seg|sec|"/.test(t) && !/min|'/.test(t);
  const k = seconds ? 1 : 60;
  const [lo, hi] = [Math.round(Math.min(a, b) * k), Math.round(Math.max(a, b) * k)];
  return lo >= 10 && hi <= 600 ? lo : null;
}

const isTableRule = (s: string) => /^[\s|:-]+$/.test(s) && s.includes('-');

export function parseRoutineText(text: string): TextRoutine {
  const out: TextRoutine = { name: null, days: [], skipped: [] };
  const taken = new Set<Weekday>();
  const nextFree = (from: Weekday | null) =>
    WEEKDAYS.find((w) => !taken.has(w) && (from === null || w > from)) ?? WEEKDAYS.find((w) => !taken.has(w)) ?? null;

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const s = clean(raw);
    if (!s || /^```/.test(raw.trim()) || isTableRule(raw)) return;

    const head = /^(rutina|routine|d[ií]a|day)\s*:\s*(.*)$/i.exec(s);
    if (head && /^rut|^rou/i.test(head[1])) {
      out.name = head[2].trim() || null;
      return;
    }
    if (head) {
      const parts = head[2].split('|').map((p) => p.trim());
      const asked = weekdayOf(parts[0]);
      const name = (asked !== null ? parts.slice(1).join(' ') : parts.join(' ')).trim();
      const weekday = asked !== null && !taken.has(asked) ? asked : nextFree(asked);
      if (weekday === null) {
        out.skipped.push({ line, text: raw.trim() });
        return;
      }
      taken.add(weekday);
      out.days.push({
        line,
        name: name || `${parts[0]}`.trim(),
        weekday,
        movedFrom: asked === null ? 'missing' : asked !== weekday ? 'taken' : 'none',
        exercises: [],
      });
      return;
    }

    const day = out.days.at(-1);
    const cells = s.split('|').map((c) => c.trim());
    let name = cells[0] ?? '';
    const withPrevious = name.startsWith('+');
    name = name.replace(/^\+\s*/, '').trim();
    const sets = parseSets(cells[1]);
    // Una fila de encabezado de tabla ("Ejercicio | Series | …") no es un ejercicio.
    if (/^(ejercicio|exercise|nombre|name)s?$/.test(normalize(name))) return;
    if (!day || cells.length < 2 || !name) {
      out.skipped.push({ line, text: raw.trim() });
      return;
    }
    const time = parseTime(cells[2]);
    const reps = time?.sure ? null : parseReps(cells[2]);
    const effort = parseEffort(cells[3]);
    const rest = parseRest(cells[4]);
    const filled: Filled[] = [];
    if (sets === null) filled.push('sets');
    if (!reps) filled.push('reps');
    if (!effort) filled.push('effort');
    if (rest === null) filled.push('rest');
    day.exercises.push({
      line,
      name,
      sets: sets ?? DEFAULTS.sets,
      repsMin: reps?.[0] ?? DEFAULTS.reps[0],
      repsMax: reps?.[1] ?? DEFAULTS.reps[1],
      time: time?.range ?? null,
      effort: effort ?? DEFAULTS.effort,
      restSec: rest,
      note: cells.slice(5).filter(Boolean).join(' · '),
      withPrevious: withPrevious && day.exercises.length > 0,
      filled,
    });
  });
  out.days.sort((a, b) => a.weekday - b.weekday);
  return out;
}

/** Lo que lleva un ejercicio del texto según se mida, y lo que hubo que rellenar. Por tiempo no hay esfuerzo. */
export function amountOf(e: TextExercise, timed: boolean | undefined) {
  if (!timed) return { repsMin: e.repsMin, repsMax: e.repsMax, filled: e.filled };
  const [repsMin, repsMax] = e.time ?? [TIME_DEFAULTS.repsMin, TIME_DEFAULTS.repsMax];
  const rest = e.filled.filter((f) => f !== 'effort' && f !== 'reps');
  return { repsMin, repsMax, filled: e.time ? rest : [...rest, 'reps' as const] };
}

/**
 * Busca el ejercicio del catálogo por su nombre (o alias, en cualquier idioma), sin importar mayúsculas ni
 * tildes. Si no hay uno igual, prueba con el más largo con que empiece ("Press inclinado con mancuernas" →
 * "Press inclinado"). null si no hay ninguno.
 */
export function findExercise<T extends { id: string; name: string; aliases: string[] }>(
  name: string,
  catalog: T[],
): T | null {
  const key = normalize(name.replace(/\s*\([^)]*\)\s*$/, ''));
  const names = catalog.flatMap((e) => [e.name, ...e.aliases].map((n) => ({ e, n: normalize(n) })));
  const exact = names.find((x) => x.n === key);
  if (exact) return exact.e;
  const prefix = names
    .filter((x) => x.n.length >= 4 && key.startsWith(`${x.n} `))
    .sort((a, b) => b.n.length - a.n.length)[0];
  return prefix?.e ?? null;
}
