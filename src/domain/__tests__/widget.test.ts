import { es as t } from '@/i18n/es';

import { FIGURES } from '../figures-2d';
import type { WeekOuting } from '../outing-plan';
import { outingSport } from '../sports';
import { type WidgetDay, WIDGET_DAYS, todayCards } from '../widget';
import type { SportOutings } from '../widget-card';
import { shortList } from '../widget-tall';

// 2026-12-28 es lunes.
const MONDAY = '2026-12-28';
const legs: WidgetDay = {
  date: '2026-12-31',
  kind: 'entreno',
  name: 'Piernas',
  muscles: ['cuadriceps', 'gluteo'],
  names: ['Sentadilla'],
  parts: [[0, 20]],
  next: { id: 's', at: 0, name: 'Sentadilla', set: 1, of: 20, plan: '20 × 4–6', picture: { like: 'x', drawing: null } },
};
const chest = (done: number, next: boolean, records = 2): WidgetDay => ({
  date: MONDAY,
  kind: 'entreno',
  name: 'Pecho',
  muscles: ['pecho'],
  names: ['Press de banca', 'Aperturas'],
  parts: [
    [Math.min(done, 4), 4],
    [Math.max(done - 4, 0), 14],
  ],
  next: next ? { id: 'p 1', at: done < 4 ? 0 : 1, name: 'Press de banca', set: 3, of: 4, plan: '4 × 4–6' } : null,
  end: next ? undefined : { minutes: 65, records },
});
const rest = (date: string): WidgetDay => ({ date, kind: 'descanso', trained: null });
const due = (date: string, status: WeekOuting['status'] = 'pendiente'): WeekOuting => ({
  weekday: 1,
  date,
  values: { kind: 'suave', distanceM: 4000, durationSec: null },
  status,
  done: 0,
  moved: false,
  edited: false,
});
const running = (planned: WeekOuting[], ran = false): SportOutings => ({
  sport: outingSport('running')!,
  planned,
  done: ran
    ? [{ id: 'o', sport: 'running', date: MONDAY, durationSec: 1360, distanceM: 4100, climbM: null, hasPath: true }]
    : [],
  last: null,
  route: null,
});
/** Lunes y jueves toca; el lunes ya se entrenó. */
const gym = { planned: [MONDAY, '2026-12-31'], fixed: true, complete: false };
const byDate = { [MONDAY]: ['gym' as const] };
const all = (days: WidgetDay[], ...outings: SportOutings[]) =>
  todayCards(days, outings, { byDate, gym }, FIGURES.hombre, t);
const first = (...days: WidgetDay[]) => all(days)[0];

it('sin empezar dice cuánto es, por dónde se empieza y una barra vacía por ejercicio', () => {
  const card = first(chest(0, true));
  const open = { label: 'Abrir Press de banca', url: 'gym://sesion/p%201' };
  expect(card).toMatchObject({
    red: null,
    wide: {
      label: 'Hoy',
      title: 'Pecho',
      text: '2 ejercicios, 18 series',
      parts: [
        [0, 4],
        [0, 14],
      ],
      then: { when: '', name: 'Press de banca', text: 'Empieza aquí, 4 × 4–6', play: open },
      corner: { what: 'busto' },
    },
    medium: { corner: null },
    square: { then: { text: '' } },
    bar: { title: 'Press de banca', play: open },
    small: { title: 'Press de banca', text: '4 × 4–6', play: open },
    body: { lit: ['pecho'], top: 8 },
  });
});

it('a mitad dice la serie que sigue, sin el peso, y el avance por ejercicio', () => {
  const card = first(chest(6, true));
  expect(card.wide).toMatchObject({
    text: '6 de 18 series',
    parts: [
      [4, 4],
      [2, 14],
    ],
    then: { text: 'Serie 3 de 4' },
  });
  expect(card.small.text).toBe('Serie 3 de 4');
});

it('al terminar dice cómo le fue y el próximo entreno, con los récords solo si hubo', () => {
  const card = first(chest(18, false), legs);
  const then = { when: 'El jueves', name: 'Piernas' };
  expect(card).toMatchObject({
    red: null,
    wide: {
      marks: ['check'],
      label: 'Listo por hoy',
      figures: [
        { n: '18', unit: 'series' },
        { n: '65', unit: 'min' },
        { n: '2', unit: 'récords' },
      ],
      corner: { what: 'cuerpo' },
      then,
    },
    medium: { text: '18 series\nen 65 min' },
    square: { text: '18 series', then, divider: true },
    bar: { text: '18 series en 65 min', side: then },
    small: { title: '¡Listo!', text: '18 series' },
  });
  expect(first(chest(18, false, 0)).wide.figures).toHaveLength(2);
  expect(first(chest(18, false))).toMatchObject({ wide: { then: null, line: ['Nada en los próximos días', ''] } });
});

it('un nombre doble va en dos renglones donde no cabe en uno', () => {
  const card = first({ ...chest(6, true), name: 'Pecho / Espalda' } as WidgetDay);
  expect([card.wide.title, card.square.title]).toEqual(['Pecho / Espalda', 'Pecho/\nEspalda']);
});

it('al descansar dice lo último que se entrenó y el próximo entreno, visto desde ese día', () => {
  const trained = { date: MONDAY, name: 'Pecho', sets: 18, muscles: ['pecho' as const], others: ['biceps' as const] };
  const days = all([{ date: '2026-12-29', kind: 'descanso', trained }, rest('2026-12-30'), legs]);
  expect(days[0]).toMatchObject({
    wide: { marks: ['moon'], title: 'Descanso', text: 'Ayer: Pecho', then: { picture: { like: 'x' } } },
    medium: { marks: [], corner: { what: 'moon' } },
    square: { title: 'Día de\ndescanso' },
    bar: { title: 'Descanso', text: 'Hoy no toca', side: { when: 'El jueves', name: 'Piernas' } },
    body: { lit: ['pecho'], dim: ['biceps'] },
  });
  // Sin nada entrenado no hay cuerpo que mostrar: va la luna.
  expect(days[1]).toMatchObject({
    wide: { marks: [], text: '', corner: { what: 'moon' }, then: { when: 'Mañana' } },
    body: null,
  });
});

it('un día de piernas muestra el cuerpo desde la cadera', () => {
  expect(first(legs).body!.top).toBeGreaterThan(150);
});

it('si se saltó lo dice sin la luna, apagado, y deja deshacerlo o mover la semana', () => {
  const card = first({ date: MONDAY, kind: 'saltado', name: 'Pecho', muscles: ['pecho'] }, legs);
  expect(card).toMatchObject({
    faded: true,
    wide: { marks: ['skip'], label: 'Lo saltaste hoy', title: 'Pecho', text: 'El jueves: Piernas' },
    square: { label: 'Saltado', then: { name: 'Piernas' } },
    small: { icon: 'skip', title: 'Saltado', text: 'por hoy' },
  });
  expect(card.wide.buttons.map((b) => [b.label, b.url])).toEqual([
    ['Deshacer', 'gym://hoy?hacer=deshacer'],
    ['Mover la semana', 'gym://hoy?hacer=mover'],
  ]);
  expect(card.medium.buttons).toHaveLength(1);
});

it('si hoy ya no falta gimnasio pero toca salir, muestra la salida', () => {
  const plan = running([due(MONDAY)]);
  expect(all([chest(18, false), legs], plan)[0]).toMatchObject({
    red: 'running',
    wide: { label: 'Gimnasio listo', title: 'Te falta la salida', text: 'Suave, 4\u00a0km', then: { name: 'Piernas' } },
    square: { label: 'Te falta', title: 'Suave,\n4\u00a0km', then: null },
    bar: { button: { label: 'Grabar', url: 'gym://grabar?deporte=running' } },
    url: 'gym://grabar?deporte=running',
  });
  expect(all([rest(MONDAY)], plan)[0].wide).toMatchObject({
    label: 'Hoy toca',
    title: 'Suave, 4\u00a0km',
    text: 'Hoy descansas del gimnasio',
  });
  // Mientras falte el gimnasio, lo de hoy es el gimnasio.
  expect(all([chest(6, true)], plan)[0].wide.title).toBe('Pecho');
});

it('con las dos cosas hechas dice que todo está listo; con solo la salida, cómo fue', () => {
  const plan = running([due(MONDAY, 'hecha')], true);
  expect(all([chest(18, false), legs], plan)[0]).toMatchObject({
    wide: {
      title: 'Todo listo',
      rows: [
        { icon: 'gym', name: 'Pecho', text: '18 series' },
        { icon: 'running', name: '4,1\u00a0km', text: 'en 22:40' },
      ],
      line: ['El jueves: ', 'Piernas'],
    },
    square: { marks: ['gym', 'running'], text: '2 de 2 hoy' },
    bar: { text: 'Gimnasio y 4,1\u00a0km' },
  });
  expect(all([rest(MONDAY), legs], plan)[0]).toMatchObject({
    wide: { title: '4,1\u00a0km', text: '22:40, a 5:32 por km', then: { name: 'Piernas' }, parts: [] },
    bar: { side: { name: 'Piernas' } },
  });
});

it('deja listos solo los días que promete, y sin rutina ninguno', () => {
  expect(all(Array.from({ length: 14 }, (_, i) => rest(`2026-12-${10 + i}`)))).toHaveLength(WIDGET_DAYS);
  expect(all([])).toEqual([]);
});

describe('el tamaño más grande', () => {
  const tall = (days: WidgetDay[], ...outings: SportOutings[]) => all(days, ...outings)[0].tall!;
  const marks = (days: WidgetDay[], ...outings: SportOutings[]) => tall(days, ...outings).week.map((d) => d.mark);
  const next = { when: 'El jueves', name: 'Piernas' };

  it('entrenando trae la lista con el que sigue, y cuánto va para el descanso', () => {
    expect(tall([chest(6, true)])).toMatchObject({
      title: 'Pecho',
      text: '6 de 18 series',
      list: [
        { name: 'Press de banca', done: 4, sets: 4, now: false },
        { name: 'Aperturas', done: 2, sets: 14, now: true },
      ],
      then: { text: 'Serie 3 de 4' },
      soFar: { when: 'Llevas hoy', name: '6 de 18 series' },
      week: [],
    });
  });

  it('de una lista larga muestra los que caben, con el que sigue', () => {
    const list = Array.from({ length: 8 }, (_, i) => ({ name: `${i}`, done: 0, sets: 3, now: i === 6 }));
    const short = shortList(list, 5, t);
    expect(short.list.map((e) => e.name)).toEqual(['3', '4', '5', '6', '7']);
    expect(short.more).toBe('Y 3 más');
    expect(shortList(list.slice(0, 5), 5, t)).toEqual({ list: list.slice(0, 5), more: '' });
  });

  it('al terminar dice cómo va la semana y qué viene', () => {
    const card = tall([chest(18, false), legs]);
    expect(card).toMatchObject({ figures: [{ n: '18' }, { n: '65' }, { n: '2' }], pairs: [next] });
    // Lunes hecho y jueves por hacer; lo demás es descanso.
    expect(card.week.map((d) => d.mark)).toEqual(['check', 'moon', 'moon', '', 'moon', 'moon', 'moon']);
    expect(card.week.findIndex((d) => d.today)).toBe(0);
  });

  it('un día saltado lleva su icono, y uno que toca salir no es descanso', () => {
    const skipped: WidgetDay = { date: '2026-12-29', kind: 'saltado', name: 'Pecho/Espalda', muscles: ['pecho'] };
    expect(marks([skipped, legs])[1]).toBe('skip');
    expect(tall([skipped, legs])).toMatchObject({ title: 'Pecho/\nEspalda', under: { name: 'Piernas' } });
    expect(marks([chest(18, false)], running([due('2027-01-02')]))[5]).toBe('');
  });

  it('si toca salir dice cuál es de la semana y qué pasa con el gimnasio', () => {
    const plan = running([due(MONDAY), due('2027-01-02')]);
    expect(tall([rest(MONDAY), legs], plan)).toMatchObject({
      title: 'Suave,\n4\u00a0km',
      line: 'Salida 1 de 2 de la semana',
      pairs: [{ when: 'Gimnasio', name: 'Hoy descansas' }, next],
      buttons: [{ label: 'Grabar' }],
    });
    expect(tall([chest(18, false), legs], plan)).toMatchObject({
      title: 'Te falta\nla salida',
      rows: [
        { icon: 'gym', text: '18 series', done: true },
        { icon: 'running', text: 'por hacer', done: false },
      ],
      pairs: [],
    });
  });

  it('después de salir trae los números, y con el gimnasio, las dos cosas', () => {
    const ran = running([due(MONDAY, 'hecha')], true);
    expect(tall([rest(MONDAY), legs], ran)).toMatchObject({
      title: '4,1',
      unit: 'km',
      figures: [
        { n: '22:40', unit: 'tiempo' },
        { n: '5:32', unit: 'por km' },
      ],
      line: '1 de 1 salida esta semana',
      outings: [[1, 1]],
    });
    expect(tall([chest(18, false), legs], ran)).toMatchObject({
      title: 'Todo listo',
      rows: [{ text: '18 series' }, { name: '4,1\u00a0km', text: 'en 22:40' }],
    });
  });
});
