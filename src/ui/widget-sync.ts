// Mantiene al día los widgets: al salir de la app, que es cuando se vuelven a ver, y al abrirla.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { loadActivities } from '@/db/all-sports';
import { getSport } from '@/db/outings';
import { loadGymWeek, loadWidgetDays } from '@/db/widget';
import { loadSportOutings } from '@/db/widget-outings';
import { sportsByDate } from '@/domain/all-sports';
import { FLAT_VIEW } from '@/domain/body-2d';
import { FIGURES } from '@/domain/figures-2d';
import { localDate } from '@/domain/logging';
import { addDays, weekStartOf } from '@/domain/week';
import { WIDGET_DAYS, todayCards } from '@/domain/widget';
import type { Drawn, WidgetCard, WidgetPanel } from '@/domain/widget-card';
import { outingCard } from '@/domain/widget-outing';
import { shortList } from '@/domain/widget-tall';
import { weekFace } from '@/domain/widget-week';
import { texts } from '@/i18n';

import { TodayWidget } from '../../modules/today-widget';
import { LIT, OFF, SOFT } from './body-tones';
import { figureSexNow } from './current-figure';
import { CARDS } from './iphone/cards';
import { sendWidgets } from './iphone/widgets';
import { pictureName } from './widget-picture';

/** Los ejercicios que caben en el tamaño más grande. */
const TALL_ROWS = 5;
/** Al abrir se espera un poco, para no frenar la primera pantalla. */
const OPEN_WAIT_MS = 3000;

const named = <T extends { picture?: Drawn }>(x: T) => ({ ...x, picture: pictureName(x.picture) });
const panel = (p: WidgetPanel) => ({ ...p, then: p.then && named(p.then) });
const ready = (card: WidgetCard) => ({
  ...card,
  wide: panel(card.wide),
  medium: panel(card.medium),
  square: panel(card.square),
  bar: named(card.bar),
  tall: card.tall && {
    ...card.tall,
    ...shortList(card.tall.list, TALL_ROWS, texts()),
    then: card.tall.then && named(card.tall.then),
  },
});

/** Lo que muestra cada widget en los próximos días. */
export async function widgetDays(db: SQLiteDatabase) {
  const [t, today] = [texts(), localDate(new Date())];
  const figure = FIGURES[figureSexNow()];
  const outings = await loadSportOutings(db, today, await getSport(db));
  const gym = await loadWidgetDays(db, today);
  const found = await loadGymWeek(db, today, gym[0]);
  // De hoy en adelante se sabe qué toca, también en la semana que viene.
  const gymWeek = found && {
    ...found,
    planned: [...found.planned, ...gym.filter((d) => d.kind !== 'descanso').map((d) => d.date)],
  };
  const byDate = sportsByDate(await loadActivities(db, { from: weekStartOf(today), to: today }));
  /** Lo del gimnasio, visto desde esa fecha. */
  const gymIn = (date: string) =>
    gymWeek && { ...gymWeek, complete: gymWeek.complete && weekStartOf(date) === weekStartOf(today) };
  const cards = todayCards(gym, outings, { byDate, gym: gymWeek }, figure, t);
  return Array.from({ length: WIDGET_DAYS }, (_, i) => {
    const date = addDays(today, i);
    return {
      date,
      today: cards[i] ?? null,
      week: weekFace(date, byDate, gymIn(date), outings, t),
      outing: outingCard(outings, date, t),
    };
  });
}

export async function syncWidget(db: SQLiteDatabase): Promise<void> {
  const figure = FIGURES[figureSexNow()];
  const days = await widgetDays(db);
  if (CARDS) await sendWidgets(days, figure);
  TodayWidget?.update(
    JSON.stringify({
      // El widget dibuja el cuerpo por su cuenta, para que siga al tema del celular.
      figure: { front: figure.front, back: figure.back, view: FLAT_VIEW, lit: LIT, off: OFF, dim: SOFT },
      days: days.map(({ today, ...d }) => ({
        ...d,
        today: today && ready(today),
        outing: ready(d.outing),
      })),
    }),
  );
}

export function useWidget() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!TodayWidget && !CARDS) return;
    // Si falla se queda con lo que mostraba: se vuelve a intentar la próxima vez.
    const run = () => void syncWidget(db).catch(() => undefined);
    const wait = setTimeout(run, OPEN_WAIT_MS);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') run();
    });
    return () => {
      clearTimeout(wait);
      watch.remove();
    };
  }, [db]);
}
