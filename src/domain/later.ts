// «Hacerlo después»: pasar hoy un ejercicio un puesto atrás, detrás del siguiente que falta. Funciones puras.
import { pairTurn } from './rest';
import { type ScheduledExercise, toBlocks } from './routine';
import { type TodayItem, itemOf, placeBlock } from './today';

type Done = Record<string, { done: number }>;

/**
 * Los puestos cuentan bloques: una biserie se mueve entera. `at`: el que se deja; `ahead`: el que pasa delante de él.
 * `next`: el ejercicio que toca ahora.
 */
export type Later = { at: number; ahead: number; next: ScheduledExercise };

/**
 * A dónde pasa el ejercicio, o null si ya se terminó o es lo único que falta. Un puesto cada vez: así sigue entre los de
 * su músculo mientras queden. Si más abajo ya no falta nada, no se mueve y se vuelve a lo que se dejó atrás.
 * `busy`: los que se acaban de dejar por lo mismo, sin hacer nada desde entonces; solo se vuelve a ellos si no hay más.
 */
export function laterFor(exercises: ScheduledExercise[], done: Done, id: string, busy: string[] = []): Later | null {
  const blocks = toBlocks(exercises);
  const left = (e: ScheduledExercise) => (done[e.id]?.done ?? 0) < e.sets;
  const at = blocks.findIndex((b) => b.items.some((e) => e.id === id));
  if (at === -1 || !blocks[at].items.some(left)) return null;
  const pending = blocks.flatMap((b, i) => (i !== at && b.items.some(left) ? [i] : []));
  if (!pending.length) return null;
  const open = pending.filter((i) => !blocks[i].items.some((e) => busy.includes(e.id)));
  const from = open.length ? open : pending;
  const ahead = from.find((i) => i > at) ?? from[0];
  const { items } = blocks[ahead];
  const turn = pairTurn(exercises, done, items[0].id)?.turn;
  return { at, ahead, next: items.find((e) => e.id === turn) ?? items.find(left)! };
}

/** La lista de hoy con el ejercicio en su nuevo puesto y las series que llevaba. `exercises` sale de esas partidas. */
export function putLater(items: TodayItem[], exercises: ScheduledExercise[], done: Done, later: Later): TodayItem[] {
  const moved = toBlocks(exercises)[later.at].items.map((e) => ({
    id: itemOf(items, e.id)?.id,
    n: done[e.id]?.done,
  }));
  const marked = items.map((it) => {
    const own = moved.find((m) => m.id === it.id);
    return own ? { ...it, later: own.n ?? 0 } : it;
  });
  return later.ahead > later.at ? placeBlock(marked, exercises, later.ahead, later.at) : marked;
}
