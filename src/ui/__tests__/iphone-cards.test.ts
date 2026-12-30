// Lo que el iPhone muestra fuera de la app. Allá una tarjeta con un error sale vacía y nadie avisa: aquí se corre cada una
// desde su texto, con los nombres que de verdad existen, y se mira que tenga sus dibujos y sus palabras.
import type { Muscle } from '@/domain/anatomy';
import { FIGURES } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { outingSport } from '@/domain/sports';
import { type WidgetDay, todayCards } from '@/domain/widget';
import { es } from '@/i18n/es';
import { outingArts, outingProps } from '@/ui/iphone/outing-card';
import { outingLayout } from '@/ui/iphone/outing-layout';
import { restArts, restProps } from '@/ui/iphone/rest-card';
import { restLayout } from '@/ui/iphone/rest-layout';
import { type WidgetOuting, dayFaces, outingFaces, pictures, restFaces } from '@/ui/iphone/today-face';
import { type TodayFaces, todayLayout } from '@/ui/iphone/today-layout';
import { entriesOf } from '@/ui/iphone/today-widget';
import { type Piece, runLayout, wordsOf } from '@/ui/iphone/testing/run-layout';

import type { Art } from '../../../modules/widget-art';

const KNOWN = new Set([
  ...Object.keys(jest.requireActual('@expo/ui/swift-ui')),
  ...Object.keys(jest.requireActual('@expo/ui/swift-ui/modifiers')),
]);
const FOLDER = 'file:///dibujos/';
const NOW = new Date(2026, 11, 28, 10).getTime();
const figure = FIGURES.hombre;

/** Los dibujos que pide una tarjeta. */
function imagesOf(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(imagesOf);
  if (typeof node !== 'object' || node === null) return [];
  const { props } = node as Piece;
  return [...(props.uiImage ? [String(props.uiImage)] : []), ...imagesOf(props.children)];
}
const linksOf = (node: unknown) =>
  [...JSON.stringify(node).matchAll(/"(?:destination|name":"widgetURL","args":\[)"?:?"?([^"]+)"/g)].map((m) => m[1]);

/** Corre la tarjeta en claro y en oscuro y comprueba que no pida un dibujo que nadie pintó. */
function check<T>(layout: unknown, props: T, arts: Art[], env: object = {}) {
  const names = new Set(arts.map((a) => FOLDER + a.name));
  const [out] = ['dark', 'light'].map((colorScheme) => {
    const pieces = runLayout(layout, props, { colorScheme, ...env }, KNOWN);
    for (const image of imagesOf(Object.values(pieces))) expect(names).toContain(image);
    return pieces;
  });
  return out;
}

const timer = (more: Partial<RestTimer> = {}): RestTimer => ({
  endsAt: NOW + 84_000,
  durationSec: 120,
  scheduledExerciseId: 'p',
  fromId: 'p',
  next: { id: 'p 2', exerciseName: 'Press de pecho', set: 3, of: 3 },
  ...more,
});

describe('el descanso en la pantalla bloqueada', () => {
  const show = (rest: RestTimer, muscles: Muscle[], env = {}) => {
    const { arts, names } = restArts(muscles, figure);
    return check(restLayout, restProps(rest, names, FOLDER, es), arts, env);
  };

  it('dice qué sigue y cuál serie; al acabarse, que ya toca', () => {
    const running = show(timer(), ['pecho']);
    expect(wordsOf(running.banner)).toEqual(expect.arrayContaining(['Descanso', 'Press de pecho', 'Serie 3 de 3']));
    expect(running.minimal).not.toBeNull();
    const over = show(timer(), ['pecho'], { isStale: true });
    expect(wordsOf(over.banner)).toEqual(expect.arrayContaining(['Te toca', 'Se acabó\nel descanso']));
    expect(wordsOf(over.compactTrailing)).toEqual(['¡Ya!']);
  });

  it('sin nada más por hacer, lo dice y no pide un músculo', () => {
    expect(wordsOf(show(timer({ next: null }), []).banner)).toContain(es.session.rest.allDone);
  });
});

describe('la salida en la pantalla bloqueada', () => {
  const going = {
    meters: 3420,
    movingMs: 1_126_000,
    mps: 1000 / 324,
    paused: false,
    target: { distanceM: 4000, durationSec: null },
  };
  const show = (more: object, pausedAt: number | null) => {
    const { arts, names } = outingArts('running');
    const props = outingProps(
      outingSport('running')!,
      { ...going, ...more },
      { at: NOW, pausedAt, folder: FOLDER },
      names,
      es,
    );
    // Apple no deja pasar de 4 KB.
    expect(JSON.stringify(props).length).toBeLessThan(3000);
    return check(outingLayout, props, arts);
  };

  it('muestra los kilómetros, el ritmo y lo que falta', () => {
    const words = wordsOf(show({}, null).banner);
    expect(words).toEqual(expect.arrayContaining(['Grabando', '3,42', '5:24', 'Ritmo por km', '580 m', 'Te faltan']));
  });

  it('en pausa el tiempo queda quieto y dice hace cuánto', () => {
    const words = wordsOf(show({ paused: true }, NOW - 72_000).banner);
    expect(words).toEqual(expect.arrayContaining(['En pausa hace', '18:46']));
  });

  it('sin plan no dice cuánto falta', () => {
    expect(wordsOf(show({ target: null }, null).banner)).not.toContain('Te faltan');
  });
});

describe('el widget de Hoy', () => {
  const today: WidgetDay = {
    date: '2026-12-28',
    kind: 'entreno',
    name: 'Pecho/Espalda',
    muscles: ['pecho', 'dorsal'],
    parts: [
      [4, 4],
      [2, 14],
    ],
    next: { id: 'p 2', name: 'Press de pecho', set: 3, of: 4, plan: '4 × 6–8' },
  };
  const done: WidgetDay = { ...today, next: null, end: { minutes: 63, records: 2 } };
  const legs: WidgetDay = { ...today, date: '2026-12-29', name: 'Pierna', muscles: ['cuadriceps'], parts: [[0, 18]] };
  const free: WidgetDay = { date: '2026-12-28', kind: 'descanso', trained: null };
  const skipped: WidgetDay = { date: '2026-12-28', kind: 'saltado', name: 'Pecho', muscles: ['pecho'] };
  const running: WidgetOuting = {
    sport: { ...outingSport('running')!, id: 'running' },
    at: NOW,
    movingMs: 1_126_000,
    paused: false,
    splits: [340_000, 680_000, 1_018_000],
    target: { distanceM: 4000, durationSec: null },
  };
  const draw = () => pictures(new Map());
  const both = (faces: Pick<TodayFaces, 'small' | 'medium'>, used: Map<string, Art>) => {
    const all: TodayFaces = { folder: FOLDER, ...faces };
    const props = { said: JSON.stringify(all) };
    const [small, medium] = ['systemSmall', 'systemMedium'].map(
      (widgetFamily) => check(todayLayout, props, [...used.values()], { widgetFamily }).widget,
    );
    return { small, medium };
  };
  const dayOf = (...days: WidgetDay[]) => {
    const d = draw();
    return both(dayFaces(todayCards(days, [], figure, es)[0], figure, d, es), d.used);
  };

  it('a mitad dice cuánto va y qué sigue; el mediano lleva a la hoja y el pequeño, a Hoy', () => {
    const { small, medium } = dayOf(today, legs);
    expect(wordsOf(small)).toEqual(['Hoy', 'Pecho/\nEspalda', '6 de 18 series']);
    expect(wordsOf(medium)).toEqual(['Hoy', 'Pecho/Espalda', '6 de 18 series', 'Press de pecho', 'Serie 3 de 4']);
    expect(linksOf(small)).toEqual(['gym://hoy']);
    expect(linksOf(medium)).toEqual(expect.arrayContaining(['gym://sesion/p%202', 'gym://hoy']));
  });

  it('terminado, de descanso, saltado y sin rutina', () => {
    expect(wordsOf(dayOf(done, legs).medium)).toEqual(
      expect.arrayContaining(['Listo por hoy', '6 series, 63 min, 2 récords', 'Mañana', 'Pierna']),
    );
    expect(wordsOf(dayOf(free, legs).medium)).toEqual(expect.arrayContaining(['Descanso', 'Mañana', 'Pierna']));
    expect(wordsOf(dayOf(skipped, legs).medium)).toEqual(expect.arrayContaining(['Deshacer', 'Mover la semana']));
    const d = draw();
    expect(wordsOf(both(dayFaces(null, figure, d, es), d.used).small)).toContain(es.widget.empty);
  });

  it('descansando y grabando van en rojo y con su reloj', () => {
    const d = draw();
    const resting = both(restFaces(timer(), ['pecho'], figure, d, es), d.used);
    expect(wordsOf(resting.small)).toEqual(['Descansa', 'Press de pecho', 'Serie 3 de 3']);
    const going = both(outingFaces(running, d, es), d.used);
    expect(wordsOf(going.medium)).toEqual([
      'Grabando',
      '3 km',
      'hechos',
      '5:38',
      'el último km',
      '4 km',
      'es lo de hoy',
    ]);
    const paused = both(outingFaces({ ...running, paused: true, splits: [] }, d, es), d.used);
    expect(wordsOf(paused.small)).toEqual(['En pausa', '18:46', '0 km', 'hechos', '--', 'el último']);
  });

  it('cambia solo: al acabarse el descanso, cada medianoche y cuando ya no sabe qué toca', () => {
    const list = [today, legs].map((d, i, all) => ({
      date: d.date,
      today: todayCards(all.slice(i), [], figure, es)[0],
    }));
    const at = (rest: Parameters<typeof entriesOf>[4], going: WidgetOuting | null) =>
      entriesOf(NOW, FOLDER, new Map(), { list, figure }, rest, going).entries;
    // Con un `null` el iPhone no guarda nada y el widget sale en blanco.
    for (const { props } of at(null, null)) for (const v of Object.values(props)) expect(typeof v).toBe('string');
    const nights = [new Date(2026, 11, 29), new Date(2026, 11, 30)];
    expect(at(null, null).map((e) => e.date)).toEqual([new Date(NOW), ...nights]);

    const resting = at({ timer: timer(), muscles: ['pecho'] }, null);
    expect(resting.map((e) => e.date)).toEqual([new Date(NOW), new Date(NOW + 84_000), ...nights]);
    expect(resting.map((e) => JSON.parse(e.props.said).small.red)).toEqual([true, false, false, false]);
    // El que ya se acabó no se muestra.
    expect(at({ timer: timer({ endsAt: NOW - 1 }), muscles: [] }, null)).toHaveLength(3);

    expect(at(null, running)).toHaveLength(1);
    expect(entriesOf(NOW, FOLDER, new Map(), null, null, running).entries).toHaveLength(1);
  });
});
