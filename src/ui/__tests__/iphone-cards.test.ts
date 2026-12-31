// Lo que el iPhone muestra fuera de la app. Allá una tarjeta con un error sale vacía y nadie avisa: aquí se corre cada una
// desde su texto, con los nombres que de verdad existen, y se mira que tenga sus dibujos y sus palabras.
import type { Muscle } from '@/domain/anatomy';
import { FIGURES } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { outingSport } from '@/domain/sports';
import { type WidgetDay, todayCards } from '@/domain/widget';
import type { SportOutings } from '@/domain/widget-card';
import { outingCard } from '@/domain/widget-outing';
import { weekFace } from '@/domain/widget-week';
import { es } from '@/i18n/es';
import { outingArts, outingProps } from '@/ui/iphone/outing-card';
import { outingLayout } from '@/ui/iphone/outing-layout';
import { restArts, restProps } from '@/ui/iphone/rest-card';
import { restLayout } from '@/ui/iphone/rest-layout';
import { type Piece, runLayout, wordsOf } from '@/ui/iphone/testing/run-layout';
import type { Family } from '@/ui/iphone/pieces';
import type { WidgetOuting } from '@/ui/iphone/shared-faces';
import { widgetLayout } from '@/ui/iphone/widget-layout';
import { type WidgetId, entriesOf } from '@/ui/iphone/widgets';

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

const targetsOf = (node: unknown) => [...JSON.stringify(node).matchAll(/"target":"([^"]+)"/g)].map((m) => m[1]);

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
  const show = (rest: RestTimer, muscles: Muscle[], env = {}, hasButtons = true) => {
    const { arts, names } = restArts(muscles, figure);
    return check(restLayout, restProps(rest, names, { folder: FOLDER, hasButtons }, es, NOW), arts, env);
  };

  it('dice qué sigue y cuál serie; al acabarse, que ya toca', () => {
    const running = show(timer(), ['pecho']);
    expect(wordsOf(running.banner)).toEqual(expect.arrayContaining(['Te toca en', 'Press de pecho', 'Serie 3 de 3']));
    expect(targetsOf(running.banner)).toEqual(['-15', '15', 'saltar']);
    expect(targetsOf(running.expandedBottom)).toEqual(['-15', '15', 'saltar']);
    expect(running.minimal).not.toBeNull();
    const over = show(timer(), ['pecho'], { isStale: true });
    expect(wordsOf(over.banner)).toEqual(expect.arrayContaining(['Te toca', 'Se acabó\nel descanso']));
    expect(targetsOf(over.banner)).toEqual([]);
    expect(wordsOf(over.compactTrailing)).toEqual(['¡Ya!']);
    // Aunque el iPhone no la haya dado por vencida.
    const late = show(timer({ endsAt: NOW - 1000 }), ['pecho']);
    expect(wordsOf(late.banner)).toContain('Se acabó\nel descanso');
    expect(targetsOf(late.banner)).toEqual([]);
  });

  // La isla abierta se corta a los 160 de alto: el reloj, la barra y los botones tienen 100 y algo.
  it('en la isla abierta el dibujo no empuja los botones', () => {
    for (const muscle of ['pecho', 'dorsal', 'cuadriceps', 'pantorrilla', 'abdomen', 'lumbar'] as Muscle[]) {
      const bottom = JSON.stringify(show(timer(), [muscle]).expandedBottom);
      const heights = [...bottom.matchAll(/"height":(\d+)/g)].map((m) => Number(m[1]));
      expect(Math.max(...heights)).toBeLessThanOrEqual(40);
    }
  });

  it('donde el iPhone no deja usarlos, no muestra botones', () => {
    const old = show(timer(), ['cuadriceps'], {}, false);
    expect([old.banner, old.expandedBottom].flatMap(targetsOf)).toEqual([]);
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

describe('los widgets', () => {
  const at = '2026-12-28';
  const today: WidgetDay = {
    date: at,
    kind: 'entreno',
    name: 'Pecho/Espalda',
    muscles: ['pecho', 'dorsal'],
    names: ['Press de banca', 'Press de pecho'],
    parts: [
      [4, 4],
      [2, 14],
    ],
    next: { id: 'p 2', at: 1, name: 'Press de pecho', set: 3, of: 14, plan: '14 × 6–8' },
  };
  const done: WidgetDay = { ...today, next: null, end: { minutes: 63, records: 2 } };
  const legs: WidgetDay = {
    ...today,
    date: '2026-12-29',
    name: 'Pierna',
    muscles: ['cuadriceps'],
    names: ['Sentadilla'],
    parts: [[0, 18]],
  };
  const free: WidgetDay = { date: at, kind: 'descanso', trained: null };
  const skipped: WidgetDay = { date: at, kind: 'saltado', name: 'Pecho', muscles: ['pecho'] };
  const sport = { ...outingSport('running')!, id: 'running' as const };
  const plan = (status: 'pendiente' | 'hecha'): SportOutings => ({
    sport,
    planned: [
      {
        weekday: 1,
        date: at,
        values: { kind: 'suave', distanceM: 4000, durationSec: null },
        status,
        done: 0,
        moved: false,
        edited: false,
      },
    ],
    done:
      status === 'hecha'
        ? [{ id: 'o', sport: 'running', date: at, durationSec: 1360, distanceM: 4100, climbM: null, hasPath: false }]
        : [],
    last: null,
    route: null,
  });
  const running: WidgetOuting = {
    sport,
    at: NOW,
    movingMs: 1_126_000,
    paused: false,
    splits: [340_000, 680_000, 1_018_000],
    target: { distanceM: 4000, durationSec: null },
  };
  const idle: SportOutings = { sport, planned: [], done: [], last: null, route: null };
  const readyFor = (days: WidgetDay[], outings: SportOutings[] = []) => {
    const cards = todayCards(days, outings, { byDate: {}, gym: null }, figure, es);
    const list = (days.length ? days : [free]).map(({ date }, i) => ({
      date,
      today: cards[i] ?? null,
      week: weekFace(date, { [at]: ['gym'] }, null, outings, es),
      outing: outingCard(outings.length ? outings : [idle], date, es),
    }));
    return { list, figure };
  };
  type Rest = Parameters<typeof entriesOf>[4];
  /** Lo que se ve de entrada en un widget: cada tamaño, en claro, en oscuro y de un solo color. */
  const see = (
    id: WidgetId,
    days: WidgetDay[],
    {
      outings = [],
      rest = null,
      going = null,
    }: { outings?: SportOutings[]; rest?: Rest; going?: WidgetOuting | null } = {},
  ) => {
    const { entries, arts } = entriesOf(NOW, FOLDER, new Map(), readyFor(days, outings), rest, going);
    const { props } = entries[id][0];
    const { faces } = JSON.parse(props.said);
    const [small, medium, large] = (['systemSmall', 'systemMedium', 'systemLarge'] as Family[]).map((widgetFamily) => {
      if (!faces[widgetFamily]) return null;
      check(widgetLayout, props, arts, { widgetFamily, widgetRenderingMode: 'accented' });
      return check(widgetLayout, props, arts, { widgetFamily, widgetRenderingMode: 'fullColor' }).widget;
    });
    return { small, medium, large };
  };

  it('a mitad dice cuánto va y qué sigue; el grande, además, la lista', () => {
    const { small, medium, large } = see('today', [today, legs]);
    expect(wordsOf(small)).toEqual(['Hoy', 'Pecho/\nEspalda', '6 de 18 series']);
    expect(wordsOf(medium)).toEqual(['Hoy', 'Pecho/Espalda', '6 de 18 series', 'Press de pecho', 'Serie 3 de 14']);
    expect(wordsOf(large)).toEqual(expect.arrayContaining(['Press de banca', 'Press de pecho', 'Serie 3 de 14']));
    // El pequeño se toca entero.
    expect(linksOf(small)).toEqual(['gym://hoy']);
    expect(linksOf(medium)).toEqual(expect.arrayContaining(['gym://sesion/p%202', 'gym://hoy']));
  });

  it('terminado, de descanso, saltado y sin rutina', () => {
    const end = see('today', [done, legs]);
    expect(wordsOf(end.medium)).toEqual(
      expect.arrayContaining(['Listo por hoy', '63', 'récords', 'Mañana:', 'Pierna']),
    );
    expect(wordsOf(end.large)).toEqual(expect.arrayContaining(['L', 'D', 'Mañana', 'Pierna']));
    expect(wordsOf(see('today', [free, legs]).medium)).toEqual(
      expect.arrayContaining(['Descanso', 'Mañana', 'Pierna']),
    );
    const lost = see('today', [skipped, legs]);
    for (const size of [lost.medium, lost.large])
      expect(wordsOf(size)).toEqual(expect.arrayContaining(['Deshacer', 'Mover la semana']));
    expect(wordsOf(see('today', []).small)).toEqual(['Fortka', es.widget.noRoutine.title]);
  });

  it('si toca salir lleva a grabar; con todo hecho, lo dice', () => {
    const due = see('today', [done, legs], { outings: [plan('pendiente')] });
    for (const size of [due.small, due.medium, due.large]) expect(wordsOf(size)).toContain('Grabar');
    expect(linksOf(due.large)).toContain('gym://grabar?deporte=running');
    const both = see('today', [done, legs], { outings: [plan('hecha')] });
    for (const size of [both.small, both.medium, both.large]) expect(wordsOf(size)).toContain('Todo listo');
  });

  it('descansando, los botones abren la app y dicen qué hacer', () => {
    const { small, medium, large } = see('today', [today, legs], { rest: { timer: timer(), muscles: ['pecho'] } });
    expect(wordsOf(small)).toEqual(['Te toca en', 'Press de pecho', 'Serie 3 de 3']);
    const urls = ['-15', '15', 'saltar'].map((what) => `gym://sesion/p%202?descanso=${what}`);
    expect(linksOf(medium)).toEqual(expect.arrayContaining(urls));
    expect(linksOf(large)).toEqual(expect.arrayContaining(urls));
  });

  it('grabando van los parciales completos; en pausa el tiempo queda escrito', () => {
    const { medium, large } = see('outing', [today], { going: running });
    expect(wordsOf(medium)).toEqual(['Grabando', '3 km', 'hechos', '5:38', 'el último km', '4 km', 'es lo de hoy']);
    expect(wordsOf(large)).toEqual(
      expect.arrayContaining(['3 de 4 km', 'Te falta 1 km', 'Km 3', 'Promedio', '5:39 por km']),
    );
    const paused = see('today', [today], { going: { ...running, paused: true, splits: [] } });
    expect(wordsOf(paused.small)).toEqual(['En pausa', '18:46', '0 km', 'hechos', '--', 'el último']);
  });

  it('Tu semana y Tu salida', () => {
    const week = see('week', [today]);
    expect(wordsOf(week.medium)).toEqual(['Esta semana', '1 día activo', 'L', 'M', 'M', 'J', 'V', 'S', 'D']);
    expect(week.large).toBeNull();
    expect(wordsOf(see('outing', [today], { outings: [plan('pendiente')] }).medium)).toContain('Grabar');
    expect(wordsOf(see('outing', [today], { outings: [plan('hecha')] }).small)).toContain('1 de 1 salida');
    expect(wordsOf(see('outing', [today], {}).medium)).toEqual(expect.arrayContaining(['Grabar', 'Armar un plan']));
  });

  it('cambia solo: al acabarse el descanso, cada medianoche y cuando ya no sabe qué toca', () => {
    const entries = (rest: Rest, going: WidgetOuting | null) =>
      entriesOf(NOW, FOLDER, new Map(), readyFor([today, legs]), rest, going).entries;
    const all = entries(null, null);
    // Con un `null` el iPhone no guarda nada y el widget sale en blanco.
    for (const { props } of Object.values(all).flat())
      for (const v of Object.values(props)) expect(typeof v).toBe('string');
    const nights = [new Date(2026, 11, 29), new Date(2026, 11, 30)];
    for (const list of Object.values(all)) {
      expect(list.map((e) => e.date)).toEqual([new Date(NOW), ...nights]);
      expect(list.at(-1)!.props.said).toContain(es.widget.stale.title);
    }

    const resting = entries({ timer: timer(), muscles: ['pecho'] }, null);
    expect(resting.today.map((e) => e.date)).toEqual([new Date(NOW), new Date(NOW + 84_000), ...nights]);
    expect(resting.today.map((e) => JSON.parse(e.props.said).faces.systemSmall.red)).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(resting.outing).toHaveLength(3);
    // El que ya se acabó no se muestra.
    expect(entries({ timer: timer({ endsAt: NOW - 1 }), muscles: [] }, null).today).toHaveLength(3);

    const going = entries(null, running);
    expect([going.today, going.outing, going.week].map((l) => l.length)).toEqual([1, 1, 3]);
    const early = entriesOf(NOW, FOLDER, new Map(), null, null, running).entries;
    expect([early.today, early.week].map((l) => l.length)).toEqual([1, 0]);
  });
});
