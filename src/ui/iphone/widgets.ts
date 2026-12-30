// Les entrega a los widgets del iPhone lo que mostrarán cada día, para que cambien solos aunque no se abra la app. Si se
// está descansando o grabando una salida, eso va primero.
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState } from 'react-native';

import { loadMusclesOf } from '@/db/muscle-work';
import type { Muscle } from '@/domain/anatomy';
import type { Figure } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { addDays } from '@/domain/week';
import type { WidgetCard } from '@/domain/widget-card';
import type { WidgetWeek } from '@/domain/widget-week';
import { texts } from '@/i18n';

import { type Art, WidgetArt } from '../../../modules/widget-art';
import { CARDS } from './cards';
import { outingDayFaces, restFaces, weekFaces } from './other-faces';
import { type Pictures, pictures } from './pictures';
import type { Faces, Said, WidgetProps } from './pieces';
import { type WidgetOuting, closedFaces, outingFaces } from './shared-faces';
import { dayFaces } from './today-faces';

export type WidgetId = 'today' | 'week' | 'outing';
export type Entry = { date: Date; props: WidgetProps };
type Day = { date: string; today: WidgetCard | null; week: WidgetWeek; outing: WidgetCard };
type Ready = { list: Day[]; figure: Figure };
type Resting = { timer: RestTimer; muscles: Muscle[] };

let days: Ready | null = null;
let rest: Resting | null = null;
let outing: WidgetOuting | null = null;

const midnight = (date: string) => new Date(`${date}T00:00:00`);

/** Lo que se ve desde ahora en cada widget y a qué hora cambia. */
export function entriesOf(
  now: number,
  folder: string,
  cache: Map<string, Art>,
  ready: Ready | null,
  resting: Resting | null,
  going: WidgetOuting | null,
): { entries: Record<WidgetId, Entry[]>; arts: Art[] } {
  const t = texts();
  const draw: Pictures = pictures(cache);
  const entry = (date: Date, faces: Faces): Entry => {
    const said: Said = { folder, faces };
    return { date, props: { said: JSON.stringify(said) } };
  };
  /** Un cambio cada medianoche. Después de la última ya no se sabe qué toca. */
  const daily = (from: number, facesOf: (day: Day) => Faces): Entry[] => {
    const { list } = ready!;
    const all = list.map((d, i) => entry(i ? midnight(d.date) : new Date(from), facesOf(d)));
    const last = list.at(-1);
    return last ? [...all, entry(midnight(addDays(last.date, 1)), closedFaces('stale', draw, t))] : all;
  };
  const entries: Record<WidgetId, Entry[]> = { today: [], week: [], outing: [] };
  // Sigue así hasta que se termine: la app lo cambia en ese momento.
  if (going) entries.today = entries.outing = [entry(new Date(now), outingFaces(going, draw, t))];
  if (ready) {
    const { figure, list } = ready;
    const over = resting && resting.timer.endsAt > now ? resting.timer.endsAt : null;
    if (!going) {
      const [timer, muscles] = [resting?.timer, resting?.muscles ?? []];
      entries.today = daily(over ?? now, (d) =>
        d.today ? dayFaces(d.today, figure, draw, t) : closedFaces('noRoutine', draw, t),
      );
      if (over)
        entries.today.unshift(
          entry(new Date(now), restFaces(timer!, muscles, list[0]?.today ?? null, figure, draw, t)),
        );
      entries.outing = daily(now, (d) => outingDayFaces(d.outing, draw, t));
    }
    entries.week = daily(now, (d) => weekFaces(d.week, draw));
  }
  return { entries, arts: [...draw.used.values()] };
}

const cache = new Map<string, Art>();
const painted = new Set<string>();
const sent: Partial<Record<WidgetId, string>> = {};
let queue: Promise<unknown> = Promise.resolve();

function send(): Promise<unknown> {
  queue = queue
    .then(async () => {
      if (!CARDS || !WidgetArt) return;
      const { entries, arts } = entriesOf(Date.now(), CARDS.folder, cache, days, rest, outing);
      // El celular limita cuántas veces al día se puede cambiar cada uno: si dice lo mismo, no se gasta una.
      const changed = (Object.keys(entries) as WidgetId[]).flatMap((id) => {
        const list = entries[id];
        const key = JSON.stringify(list.map((e, i) => [i ? +e.date : 0, e.props]));
        return list.length && key !== sent[id] ? [{ id, list, key }] : [];
      });
      if (!changed.length) return;
      const fresh = arts.filter((a) => !painted.has(a.name));
      if (fresh.length) await WidgetArt.paint(CARDS.folder, JSON.stringify(fresh));
      for (const a of fresh) painted.add(a.name);
      for (const { id, list, key } of changed) {
        CARDS.widgets[id].updateTimeline(list);
        sent[id] = key;
      }
    })
    .catch(() => undefined);
  return queue;
}

/** Lo de los próximos días, al abrir la app y al salir de ella. */
export function sendWidgets(list: Day[], figure: Figure): Promise<unknown> {
  days = { list, figure };
  return send();
}

/** El descanso que corre: se muestra al salir de la app. */
export function noteRest(db: SQLiteDatabase, timer: RestTimer | null): void {
  if (!CARDS) return;
  const next = timer && { timer, muscles: [] as Muscle[] };
  rest = next;
  const id = timer?.next?.exerciseId;
  const muscles = id ? loadMusclesOf(db, id).catch(() => []) : Promise.resolve([]);
  muscles.then((found) => {
    if (next) next.muscles = found;
    // Desde la tarjeta de la pantalla bloqueada se puede cambiar sin entrar.
    if (rest === next && AppState.currentState !== 'active') send();
  });
}

/** La salida que se graba. Con la app por fuera, los widgets cambian en cada parcial y al pausar. */
export function noteOuting(next: WidgetOuting | null): void {
  if (!CARDS) return;
  const changed = next?.splits.length !== outing?.splits.length || next?.paused !== outing?.paused;
  outing = next;
  if (changed && AppState.currentState !== 'active') send();
}
