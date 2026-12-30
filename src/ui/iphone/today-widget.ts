// Le entrega al widget de Hoy del iPhone lo que mostrará cada día, para que cambie solo aunque no se abra la app. Si se
// está descansando o grabando una salida, eso va primero.
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState } from 'react-native';

import { loadMusclesOf } from '@/db/muscle-work';
import type { Muscle } from '@/domain/anatomy';
import type { Figure } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { addDays } from '@/domain/week';
import type { WidgetCard } from '@/domain/widget-card';
import { texts } from '@/i18n';

import { type Art, WidgetArt } from '../../../modules/widget-art';
import { CARDS } from './cards';
import { type Faces, type WidgetOuting, dayFaces, outingFaces, pictures, restFaces } from './today-face';
import type { TodayFaces, TodayProps } from './today-layout';

export type TodayEntry = { date: Date; props: TodayProps };
type Day = { date: string; today: WidgetCard | null };

let days: { list: Day[]; figure: Figure } | null = null;
let rest: { timer: RestTimer; muscles: Muscle[] } | null = null;
let outing: WidgetOuting | null = null;

const midnight = (date: string) => new Date(`${date}T00:00:00`);

/** Lo que se ve desde ahora y a qué hora cambia. */
export function entriesOf(
  now: number,
  folder: string,
  cache: Map<string, Art>,
  ready: { list: Day[]; figure: Figure } | null,
  resting: typeof rest,
  going: WidgetOuting | null,
): { entries: TodayEntry[]; arts: Art[] } {
  const t = texts();
  const draw = pictures(cache);
  const entry = (date: Date, faces: Faces): TodayEntry => {
    const all: TodayFaces = { folder, ...faces };
    return { date, props: { said: JSON.stringify(all) } };
  };
  const entries: TodayEntry[] = [];
  // Sigue así hasta que se termine: la app lo cambia en ese momento.
  if (going) entries.push(entry(new Date(now), outingFaces(going, draw, t)));
  else if (ready) {
    const { list, figure } = ready;
    const over = resting && resting.timer.endsAt > now ? resting.timer.endsAt : null;
    if (over) entries.push(entry(new Date(now), restFaces(resting!.timer, resting!.muscles, figure, draw, t)));
    list.forEach((d, i) =>
      entries.push(entry(i ? midnight(d.date) : new Date(over ?? now), dayFaces(d.today, figure, draw, t))),
    );
    // Después ya no se sabe qué toca.
    const last = list.at(-1);
    if (last) entries.push(entry(midnight(addDays(last.date, 1)), dayFaces(null, figure, draw, t)));
  }
  return { entries, arts: [...draw.used.values()] };
}

const cache = new Map<string, Art>();
const painted = new Set<string>();
let sent = '';
let queue: Promise<unknown> = Promise.resolve();

function send(): Promise<unknown> {
  queue = queue
    .then(async () => {
      if (!CARDS || !WidgetArt) return;
      const { entries, arts } = entriesOf(Date.now(), CARDS.folder, cache, days, rest, outing);
      // El celular limita cuántas veces al día se puede cambiar: si es lo mismo, no se gasta una.
      if (!entries.length) return;
      const key = JSON.stringify(entries.map((e, i) => [i ? +e.date : 0, e.props]));
      if (key === sent) return;
      const fresh = arts.filter((a) => !painted.has(a.name));
      if (fresh.length) await WidgetArt.paint(CARDS.folder, JSON.stringify(fresh));
      for (const a of fresh) painted.add(a.name);
      CARDS.today.updateTimeline(entries);
      sent = key;
    })
    .catch(() => undefined);
  return queue;
}

/** Lo de los próximos días, al abrir la app y al salir de ella. */
export function sendToday(list: Day[], figure: Figure): Promise<unknown> {
  days = { list, figure };
  return send();
}

/** El descanso que corre: se muestra al salir de la app. */
export function noteRest(db: SQLiteDatabase, timer: RestTimer | null): void {
  if (!CARDS) return;
  const next = timer && { timer, muscles: [] as Muscle[] };
  rest = next;
  const id = timer?.next?.exerciseId;
  if (id)
    loadMusclesOf(db, id)
      .then((muscles) => next && (next.muscles = muscles))
      .catch(() => undefined);
}

/** La salida que se graba. Con la app por fuera, el widget cambia en cada parcial y al pausar. */
export function noteOuting(next: WidgetOuting | null): void {
  if (!CARDS) return;
  const changed = next?.splits.length !== outing?.splits.length || next?.paused !== outing?.paused;
  outing = next;
  if (changed && AppState.currentState !== 'active') send();
}
