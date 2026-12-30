// La cuenta del descanso en la pantalla bloqueada y en la isla del iPhone. Avanza sola y, al acabarse, se pone roja.
import type { SQLiteDatabase } from 'expo-sqlite';

import { loadMusclesOf } from '@/db/muscle-work';
import type { Muscle } from '@/domain/anatomy';
import { FIGURES, type Figure, halfOf } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { restWords } from '@/domain/rest-notice';
import { bodyOf } from '@/domain/widget';
import { texts } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { figureSexNow } from '@/ui/current-figure';

import { type Art, WidgetArt } from '../../../modules/widget-art';
import { type Ground, bodyArt, iconArt, markArt } from './art';
import { CARDS } from './cards';
import type { RestProps } from './rest-layout';

const GROUNDS: Ground[] = ['dark', 'light', 'red', 'island'];
/** Con más letras, el nombre no cabe junto a las casillas de las series. */
const LONG_NAME = 20;
const MANY_SETS = 6;

type Pictures = Pick<RestProps, 'icon' | 'mark' | 'bust'>;

/** Los dibujos de la tarjeta: la mancuerna, la marca y el músculo que sigue. */
export function restArts(muscles: Muscle[], figure: Figure): { arts: Art[]; names: Pictures } {
  const arts: Art[] = [];
  const add = (art: Art) => {
    arts.push(art);
    return art.name;
  };
  const each = (make: (ground: Ground) => Art) =>
    Object.fromEntries(GROUNDS.map((g) => [g, add(make(g))])) as Record<Ground, string>;
  const body = bodyOf(muscles, figure);
  const side = halfOf(figure, new Set(muscles)).back ? 'back' : 'front';
  const names = {
    icon: each((g) => iconArt('dumbbell', 24, g)),
    mark: {
      dark: add(markArt(14, '#a3a3a3')),
      light: add(markArt(14, '#585858')),
      red: add(markArt(14, '#f0d2d2')),
    },
    bust: body && each((g) => bodyArt(figure, body, g, { width: 52, sides: [side] })),
  };
  return { arts, names };
}

export function restProps(timer: RestTimer, pictures: Pictures, folder: string, t: Dict): RestProps {
  const { next } = timer;
  const { from, to, name, set } = restWords(timer, t);
  const r = t.session.rest;
  const marks = next && next.exerciseName.length <= LONG_NAME && next.of <= MANY_SETS;
  return {
    from,
    to,
    label: r.title,
    over: next ? r.turn : r.title,
    title: r.overTwo,
    now: r.now,
    name,
    set,
    done: marks ? next.set - 1 : 0,
    of: marks ? next.of : 0,
    app: 'Fortka',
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
    const props = restProps(timer, await picturesFor(db, timer.next?.exerciseId, CARDS.folder), CARDS.folder, t);
    if (mine !== turn) return;
    const { url } = restWords(timer, t);
    const ends = new Date(timer.endsAt);
    const shown = CARDS.rest.getInstances();
    // A dónde lleva no se puede cambiar: si es otro ejercicio, es otra tarjeta.
    if (shown.length === 1 && url === shownUrl) return await shown[0].update(props, ends);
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
