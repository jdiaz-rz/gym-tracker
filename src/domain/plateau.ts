// Estancado: varias semanas haciendo un ejercicio con la misma variante sin superar lo mejor reciente, y qué probar.
// Los límites son una elección prudente de la app, no una regla exacta. Funciones puras.
import { deloadLoad } from './deload';
import { type Suggestion, bestEstimate, repsAt, workingSets } from './progression';
import { type HistSet, type Rule, bestSet, daysBetween, sessionsOf } from './records';
import { type WeightUnit, toKg } from './units';

/** Sin mejorar durante estos días y estos entrenos (los dos). */
export const STUCK_DAYS = 21;
export const STUCK_SESSIONS = 4;
/** Una pausa más larga que esta empieza de cero: al volver no se compara con lo de antes. */
const BREAK_DAYS = 21;
/** Tras probar algo, o tras una descarga, se espera este tiempo (y otra vez STUCK_SESSIONS) antes de volver a avisar. */
const TRY_DAYS = 28;
/** Lo que calla «Ahora no». */
export const SNOOZE_DAYS = 21;
/** Con estos ejercicios estancados a la vez se propone una descarga en vez de avisar de cada uno. */
export const MANY = 3;
/** Si el peso de más abajo quita más que esto, el salto es muy grande: mejor cambiar las repeticiones. */
const MIN_RATIO = 0.8;

/** 'bajar': quitar un 10 % y volver a subir. 'reps': otro rango de repeticiones. */
export type PlateauFix = 'bajar' | 'reps';

/** Lo que se respondió: probar algo o «Ahora no». `after`: la última sesión que había al responder. */
export type PlateauAnswer = { kind: PlateauFix | 'no'; on: string; after: string };

export type PlateauState =
  | { kind: 'estancado'; weeks: number; sessions: number; tried: PlateauFix | null; since: string; last: string }
  /** Se aceptó probar algo y todavía no se ha entrenado con eso. */
  | { kind: 'reinicio'; fix: PlateauFix };

type Session = { date: string; workingKg: number; sets: HistSet[] };

const repsWith = (s: Session, kg: number) =>
  s.sets.reduce((n, x) => (Math.abs(x.weightKg - kg) < 1e-6 ? n + x.reps : n), 0);

/**
 * El último día que hubo una mejora: una serie mejor, más peso (o menos ayuda) o, con el mismo peso, más repeticiones
 * entre todas las series. El primero cuenta como punto de partida.
 */
function improvedAt(sessions: Session[], rule: Rule): string {
  const [first] = sessions;
  let date = first.date;
  let best = bestSet(first.sets, rule, first.date);
  let load = first.workingKg;
  let reps = repsWith(first, load);
  for (const s of sessions.slice(1)) {
    const top = bestSet(best ? [best, ...s.sets] : s.sets, rule, s.date);
    const more = rule.kind === 'ayuda' ? load - s.workingKg : s.workingKg - load;
    const same = Math.abs(more) < 1e-6;
    const now = repsWith(s, s.workingKg);
    if (top !== best || more > 1e-6 || (same && now > reps)) date = s.date;
    best = top;
    if (more > 1e-6 || same) {
      reps = same ? Math.max(reps, now) : now;
      load = s.workingKg;
    }
  }
  return date;
}

/** `sets`: todas las series de la variante, de la más vieja a la más nueva. `deloads`: los días de descarga. */
export function plateauOf(input: {
  sets: HistSet[];
  rule: Rule;
  deloads: Set<string>;
  answers: PlateauAnswer[];
  today: string;
}): PlateauState | null {
  const { rule, deloads, today } = input;
  const all = sessionsOf(input.sets, rule).filter((s) => !deloads.has(s.date));
  const last = all.at(-1);
  if (!last || daysBetween(last.date, today) > BREAK_DAYS) return null;
  const answers = [...input.answers].sort((a, b) => a.on.localeCompare(b.on));
  const tries = answers.filter((a): a is PlateauAnswer & { kind: PlateauFix } => a.kind !== 'no');
  const pending = tries.at(-1);
  if (pending && pending.after === last.date) return { kind: 'reinicio', fix: pending.kind };

  // Solo el último tramo sin pausas largas.
  let from = all.length - 1;
  while (from > 0 && daysBetween(all[from - 1].date, all[from].date) <= BREAK_DAYS) from--;
  const recent = all.slice(from);
  const since = improvedAt(recent, rule);
  const after = (date: string) => recent.filter((s) => s.date > date).length;
  if (after(since) < STUCK_SESSIONS || daysBetween(since, last.date) < STUCK_DAYS) return null;

  if (answers.some((a) => a.kind === 'no' && daysBetween(a.on, today) < SNOOZE_DAYS)) return null;
  const restarts = [
    ...tries.map((a) => a.after),
    [...deloads]
      .filter((d) => d <= today)
      .sort()
      .at(-1) ?? '',
  ];
  if (restarts.some((d) => d && (daysBetween(d, today) < TRY_DAYS || after(d) < STUCK_SESSIONS))) return null;

  const tried = tries.filter((a) => a.after >= since).at(-1)?.kind ?? null;
  return {
    kind: 'estancado',
    weeks: Math.floor(daysBetween(since, today) / 7),
    sessions: after(since),
    tried,
    since,
    last: last.date,
  };
}

type Load = { increment: number; unit: WeightUnit; assisted: boolean; bodyKg: number | null };

/** Un 10 % más fácil, con los saltos de la máquina, o null si no hay un peso así. */
export function easierLoad(weightKg: number, { increment, unit, assisted, bodyKg }: Load): number | null {
  const step = toKg(increment, unit);
  if (assisted) return step > 0 ? weightKg + step : null;
  if (weightKg <= 0) return null;
  if (bodyKg !== null) {
    // Con el cuerpo, el 10 % es de todo lo que se mueve: el lastre baja más, hasta quedar sin él.
    const added = Math.max(0, (weightKg + bodyKg) * 0.9 - bodyKg);
    const kg = step > 0 ? Math.round(added / step) * step : added;
    return kg < weightKg ? kg : null;
  }
  const kg = deloadLoad(weightKg, increment, unit);
  return kg < weightKg && kg / weightKg >= MIN_RATIO ? kg : null;
}

/** Otro rango de repeticiones: más si hoy son pocas, menos si son muchas. */
export function otherReps(min: number, max: number): { min: number; max: number } {
  const width = Math.max(2, max - min);
  return max <= 10 ? { min: max, max: max + width } : { min: Math.max(5, min - width), max: Math.max(7, min) };
}

/** Fuerza estimada de la última vez, con el cuerpo si se suma; null si no se puede saber. */
function strengthOf(sets: { weightKg: number; reps: number }[], l: Load): number | null {
  if (l.assisted || !sets.some((s) => s.weightKg > 0)) return null;
  return bestEstimate(sets.map((s) => ({ weightKg: s.weightKg + (l.bodyKg ?? 0), reps: s.reps })));
}

/** Peso para hacer la mitad del rango, con la fuerza estimada de la última vez; null si no se puede estimar. */
function loadFor(sets: { weightKg: number; reps: number }[], min: number, max: number, l: Load): number | null {
  const body = l.bodyKg ?? 0;
  const estimate = strengthOf(sets, l);
  if (estimate === null) return null;
  const step = toKg(l.increment, l.unit);
  const kg = estimate / (1 + (min + max) / 2 / 30) - body;
  return step > 0 ? Math.max(0, Math.floor(kg / step + 1e-9) * step) : Math.max(0, kg);
}

/** Cambia la sugerencia normal si el ejercicio está estancado o si toca empezar lo que se aceptó probar. */
/** De lo estancado hacia adelante: con cuánto sigue, lo que va después y el primer peso que ya es más que hoy. */
export function climbSteps(
  stuckKg: number,
  lowerKg: number,
  { increment, unit, assisted, maxKg }: Omit<Load, 'bodyKg'> & { maxKg: number },
): number[] {
  const step = toKg(increment, unit) * (assisted ? -1 : 1);
  const back = lowerKg + step;
  const beyond = stuckKg + step;
  const between = assisted ? back > stuckKg + 1e-6 : back < stuckKg - 1e-6;
  const possible = beyond > -1e-6 && beyond <= maxKg + 1e-6;
  return [lowerKg, between ? back : stuckKg, ...(possible ? [Math.max(0, beyond)] : [])];
}

export function withPlateau(
  normal: Suggestion | null,
  state: PlateauState | null | undefined,
  input: Load & {
    previous: { weightKg: number; reps: number }[];
    repsMin: number;
    repsMax: number;
    maxKg: number;
  },
): Suggestion | null {
  const work = workingSets(input.previous, input.assisted);
  if (!normal || !state || !work) return normal;
  const fromKg = work.weightKg;
  if (state.kind === 'reinicio') {
    const kg =
      state.fix === 'bajar' ? easierLoad(fromKg, input) : loadFor(work.sets, input.repsMin, input.repsMax, input);
    if (kg === null) return normal;
    const weightKg = Math.min(kg, input.maxKg);
    const estimate = strengthOf(work.sets, input);
    // Las repeticiones que saldrían con ese peso, dentro de las de la rutina.
    const reps = estimate === null ? null : repsAt(estimate, weightKg + (input.bodyKg ?? 0));
    const expectedReps = reps === null ? null : Math.min(input.repsMax, Math.max(input.repsMin, reps));
    return { kind: 'reinicio', fix: state.fix, weightKg, expectedReps };
  }
  // Si toca subir, no está estancado; y si faltan series, primero hay que completarlas.
  const stays = normal.kind === 'mantener' && (normal.why === 'en_rango' || normal.why === 'bajo_una_vez');
  if (!stays && normal.kind !== 'bajar') return normal;
  const lowerKg = state.tried === 'bajar' ? null : easierLoad(fromKg, input);
  const { weeks, sessions, since, last } = state;
  const reps = lowerKg === null ? otherReps(input.repsMin, input.repsMax) : null;
  // Mientras no se acepte, el peso es el de siempre.
  return { kind: 'estancado', weightKg: fromKg, lowerKg, reps, weeks, sessions, since, last };
}
