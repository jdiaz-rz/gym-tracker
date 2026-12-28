// «Tengo menos»: cuánto dura lo que falta de hoy y qué recortar para que quepa en un tiempo. Funciones puras.
import type { Muscle } from './anatomy';
import type { ExerciseKind } from './catalog';
import { restFor } from './rest';
import { type ScheduledExercise, isTimed } from './routine';
import { type TodayItem, itemOf } from './today';

/** Lo que dura una serie de repeticiones. */
export const SET_SEC = 40;
/** Pasar de una máquina a otra. */
const CHANGE_SEC = 60;
/** Entre los dos de una biserie. */
const BETWEEN_SEC = 15;
/** De aquí no baja ninguno: antes se quita otro. */
const MIN_SETS = 2;

export type Work = { kind: ExerciseKind; primary: Muscle; secondary: Muscle[] };

export type ShortExercise = {
  id: string;
  sets: number;
  done: number;
  setSec: number;
  restSec: number;
  group: number | null;
  /** null si no se sabe qué trabaja. */
  work: Work | null;
};

export function toShort(
  exercises: ScheduledExercise[],
  done: Record<string, { done: number; exerciseId: string }>,
  works: Map<string, Work>,
): ShortExercise[] {
  return exercises.map((e) => ({
    id: e.id,
    sets: e.sets,
    done: done[e.id]?.done ?? 0,
    setSec: isTimed(e) ? e.repsMax : SET_SEC,
    restSec: restFor(e),
    group: e.supersetGroup,
    work: works.get(done[e.id]?.exerciseId ?? e.options[0].exerciseId) ?? null,
  }));
}

/** Minutos que faltan. `pace`: cuánto más tarda la persona que este cálculo. */
export function minutesLeft(list: ShortExercise[], pace = 1): number {
  const left = (e: ShortExercise) => Math.max(0, e.sets - e.done);
  const pending = list.filter(left);
  if (!pending.length) return 0;
  let sec = (pending.length - 1) * CHANGE_SEC;
  let rest = 0;
  for (const e of pending) {
    sec += left(e) * e.setSec;
    const group = e.group === null ? [e] : pending.filter((o) => o.group === e.group);
    // En biserie se descansa una vez por vuelta, con el descanso del último.
    if (e !== group.at(-1)) continue;
    const rounds = Math.max(...group.map(left));
    rest = e.restSec;
    sec += rounds * rest + (group.reduce((n, o) => n + left(o), 0) - rounds) * BETWEEN_SEC;
  }
  // Después de la última serie no se descansa.
  return ((sec - rest) * pace) / 60;
}

/**
 * Lo que queda para que quepa en `minutes`. Primero bajan a 2 series los de un solo músculo y se quitan los que otro ya
 * trabaja; luego bajan los grandes y se quitan los repetidos; al final, lo demás. En cada paso, el que tiene más series y,
 * si empatan, el que va más abajo. Lo hecho y lo fijado (`fixed`) no se tocan, y siempre queda uno.
 */
export function fitDay(
  list: ShortExercise[],
  minutes: number,
  { pace = 1, fixed = [] }: { pace?: number; fixed?: string[] } = {},
): ShortExercise[] {
  let now = list;
  const free = (e: ShortExercise) => !fixed.includes(e.id) && e.done < e.sets;
  // Una biserie baja junta: si no, no se ahorra casi nada.
  const pairOf = (e: ShortExercise) => (e.group === null ? [e] : now.filter((o) => o.group === e.group));
  const big = (e: ShortExercise) => e.work?.kind !== 'aislamiento';
  const can = (e: ShortExercise) => free(e) && e.sets > Math.max(MIN_SETS, e.done);

  const lower = (which: (e: ShortExercise) => boolean): boolean => {
    const some = now.filter((e) => can(e) && which(e));
    if (!some.length) return false;
    const most = Math.max(...some.map((e) => e.sets));
    const at = some.findLast((e) => e.sets === most)!;
    const together = pairOf(at).filter((e) => e.sets === most && can(e));
    now = now.map((e) => (together.includes(e) ? { ...e, sets: e.sets - 1 } : e));
    return true;
  };
  const drop = (which: (e: ShortExercise) => boolean): boolean => {
    const at = now.length > 1 && now.findLast((e) => free(e) && e.done === 0 && which(e));
    if (!at) return false;
    now = now.filter((e) => e !== at);
    return true;
  };
  const worked = (e: ShortExercise, helped: boolean) =>
    now.some(
      (o) =>
        o !== e &&
        e.work &&
        (o.work?.primary === e.work.primary || (helped && !!o.work?.secondary.includes(e.work.primary))),
    );

  while (minutesLeft(now, pace) > minutes) {
    const cut =
      lower((e) => !big(e)) ||
      drop((e) => !big(e) && worked(e, true)) ||
      lower(big) ||
      drop((e) => big(e) && worked(e, false)) ||
      drop((e) => !big(e)) ||
      drop(big);
    if (!cut) break;
  }
  return now;
}

/** Los tiempos que se pueden pedir, de 5 en 5: hasta el último que ya recorta algo. null si no hay nada que recortar. */
export function timeRange(total: number): { min: number; max: number; start: number } | null {
  const max = Math.ceil(Math.round(total) / 5) * 5 - 5;
  const min = 10;
  if (max < min) return null;
  return { min, max, start: Math.min(max, Math.max(min, Math.round((total * 0.6) / 5) * 5)) };
}

/** Lo que se recortó de una partida, para devolverla. `to`: series con que quedó; null = se quitó. */
export type Trim = { item: TodayItem; at: number; to: number | null };

/** La lista de hoy recortada como `fitted`. */
export function trimItems(
  items: TodayItem[],
  exercises: ScheduledExercise[],
  fitted: ShortExercise[],
): { items: TodayItem[]; trims: Trim[] } {
  const trims: Trim[] = [];
  for (const ex of exercises) {
    const item = itemOf(items, ex.id);
    const sets = fitted.find((f) => f.id === ex.id)?.sets ?? null;
    if (item && sets !== ex.sets) trims.push({ item, at: items.indexOf(item), to: sets });
  }
  const trimOf = (it: TodayItem) => trims.find((x) => x.item.id === it.id);
  return {
    items: items.filter((it) => trimOf(it)?.to !== null).map((it) => ({ ...it, sets: trimOf(it)?.to ?? it.sets })),
    trims: trims.sort((a, b) => a.at - b.at),
  };
}

/** Devuelve lo recortado. Lo que se cambió después a mano se queda como esté. */
export function untrimItems(items: TodayItem[], trims: Trim[]): TodayItem[] {
  const back = items.map((it) => {
    const trim = trims.find((x) => x.item.id === it.id);
    return trim && trim.to === it.sets ? { ...it, sets: trim.item.sets } : it;
  });
  for (const { item, at, to } of trims)
    if (to === null && !back.some((it) => it.id === item.id)) back.splice(at, 0, item);
  return back;
}

/** Cuánto más (o menos) tarda la persona que el cálculo, según sus entrenos. Con menos de 3, el cálculo tal cual. */
export function paceOf(workouts: { minutes: number; expected: number }[]): number {
  const ratios = workouts
    .map((w) => w.minutes / w.expected)
    // Anotar todo junto al final, o dejar la app a medias, no dice cuánto se tardó.
    .filter((r) => r >= 0.5 && r <= 2.5)
    .sort((a, b) => a - b);
  if (ratios.length < 3) return 1;
  const mid = Math.floor(ratios.length / 2);
  return ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2;
}
