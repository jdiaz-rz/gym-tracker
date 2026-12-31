// La cuenta del descanso en la pantalla bloqueada y en la isla del iPhone. Avanza sola y, al acabarse, se pone roja.
import type { SQLiteDatabase } from 'expo-sqlite';

import { loadMusclesOf } from '@/db/muscle-work';
import type { Muscle } from '@/domain/anatomy';
import { FIGURES, type Figure } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { restWords } from '@/domain/rest-notice';
import { bodyOf } from '@/domain/widget';
import { texts } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { figureSexNow } from '@/ui/current-figure';

import { type Art, WidgetArt } from '../../../modules/widget-art';
import { type Ground, bustArt, iconArt, markArt } from './art';
import { CARDS } from './cards';
import { restButtons } from './rest-buttons';
import type { RestProps } from './rest-layout';

const GROUNDS = ['dark', 'light', 'red', 'island'] as const;
/** Las casillas de las series que caben junto al reloj, y con un reloj de diez minutos o más. */
const MOST_SETS = { short: 5, long: 3 };

/** Lo más ancho que se ve el músculo. */
const BUST = 62;

type Pictures = Pick<RestProps, 'icon' | 'mark' | 'bust'>;

/** Los dibujos de la tarjeta: la mancuerna, la marca y el músculo que sigue. */
export function restArts(muscles: Muscle[], figure: Figure): { arts: Art[]; names: Pictures } {
  const arts: Art[] = [];
  const add = (art: Art) => {
    arts.push(art);
    return art.name;
  };
  const each = (make: (ground: Ground) => Art) =>
    Object.fromEntries(GROUNDS.map((g) => [g, add(make(g))])) as Record<(typeof GROUNDS)[number], string>;
  const body = bodyOf(muscles, figure);
  const bust = body && bustArt(figure, body, 'dark', BUST);
  const names = {
    icon: each((g) => iconArt('dumbbell', 24, g)),
    mark: {
      dark: add(markArt(16, '#b32424')),
      light: add(markArt(16, '#a31e1e')),
      red: add(markArt(16, '#ffffff')),
    },
    bust: body && bust && { ...each((g) => bustArt(figure, body, g, BUST)), tall: bust.height / bust.width },
  };
  return { arts, names };
}

export function restProps(
  timer: RestTimer,
  pictures: Pictures,
  { folder, hasButtons }: { folder: string; hasButtons: boolean },
  t: Dict,
  now = Date.now(),
): RestProps {
  const { next } = timer;
  const { from, to, name, set } = restWords(timer, t);
  const r = t.session.rest;
  const ended = timer.endsAt <= now;
  const marks = next && next.of <= (to - from >= 600_000 ? MOST_SETS.long : MOST_SETS.short);
  return {
    from,
    to,
    ended,
    label: next ? t.widget.turnIn : r.title,
    over: next ? r.turn : r.title,
    title: r.overTwo,
    now: r.now,
    name,
    set,
    done: marks ? next.set - 1 : 0,
    of: marks ? next.of : 0,
    buttons: hasButtons ? restButtons(t) : [],
    folder,
    ...pictures,
  };
}

/** Los que ya se pintaron desde que se abrió la app. */
const painted = new Map<string, Pictures>();

async function picturesFor(db: SQLiteDatabase, exerciseId: string | undefined, folder: string): Promise<Pictures> {
  const sex = figureSexNow();
  const key = `${sex} ${exerciseId}`;
  const ready = painted.get(key);
  if (ready) return ready;
  const { arts, names } = restArts(exerciseId ? await loadMusclesOf(db, exerciseId) : [], FIGURES[sex]);
  await WidgetArt!.paint(folder, JSON.stringify(arts));
  painted.set(key, names);
  return names;
}

/** El último pedido manda: mientras se pinta pudo cambiar el descanso. */
let turn = 0;
let shownUrl = '';

/** Muestra este descanso, o pone al día el que ya se ve. Si el celular no deja, no pasa nada: quedan los avisos. */
export async function showRest(db: SQLiteDatabase, timer: RestTimer): Promise<void> {
  if (!CARDS || !WidgetArt) return;
  const mine = ++turn;
  try {
    const t = texts();
    const props = restProps(timer, await picturesFor(db, timer.next?.exerciseId, CARDS.folder), CARDS, t);
    if (mine !== turn) return;
    const { url } = restWords(timer, t);
    const ends = new Date(timer.endsAt);
    const shown = CARDS.rest.getInstances();
    // A dónde lleva no se puede cambiar: si es otro ejercicio, es otra tarjeta.
    if (shown.length === 1 && url === shownUrl) return await shown[0].update(props, ends);
    // Si ya se acabó no se pone una nueva: solo se cambia la que se esté viendo.
    if (props.ended) return;
    await Promise.all(shown.map((card) => card.end('immediate')));
    if (mine !== turn) return;
    CARDS.rest.start(props, url, ends);
    shownUrl = url;
  } catch {}
}

export async function hideRest(): Promise<void> {
  if (!CARDS) return;
  turn++;
  try {
    await Promise.all(CARDS.rest.getInstances().map((card) => card.end('immediate')));
  } catch {}
}
