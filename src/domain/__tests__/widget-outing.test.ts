import { es as t } from '@/i18n/es';

import type { Outing } from '../outings';
import type { PlanStatus, PlanValues, WeekOuting } from '../outing-plan';
import { OUTING_SPORTS, type OutingSportId, type SportId, outingSport } from '../sports';
import { addDays } from '../week';
import { type SportOutings, outlineOf } from '../widget-card';
import { outingCard } from '../widget-outing';
import { type GymWeek, weekFace } from '../widget-week';

// 2026-12-28 es lunes.
const MONDAY = '2026-12-28';
const [TUESDAY, WEDNESDAY, SATURDAY] = [1, 2, 5].map((n) => addDays(MONDAY, n));

const plan = (date: string, status: PlanStatus = 'pendiente', values?: Partial<PlanValues>): WeekOuting => ({
  weekday: 1,
  date,
  values: { kind: 'suave', distanceM: 4000, durationSec: null, ...values } as PlanValues,
  status,
  done: 0,
  moved: false,
  edited: false,
});
const out = (date: string, distanceM: number | null = 4100): Outing => ({
  id: date,
  sport: 'running',
  date,
  durationSec: 1360,
  distanceM,
  climbM: null,
  hasPath: false,
});
const of = (id: OutingSportId, planned: WeekOuting[], done: Outing[] = []): SportOutings => ({
  sport: outingSport(id)!,
  planned,
  done,
  last: done.at(-1) ?? null,
  route: null,
});
const long = plan(SATURDAY, 'pendiente', { kind: 'larga', distanceM: 6000 });

describe('tu salida', () => {
  it('si toca hoy va roja, con cómo hacerla y cuál es de la semana', () => {
    const all = [of('running', [plan(MONDAY, 'hecha'), plan(WEDNESDAY), long])];
    expect(outingCard(all, WEDNESDAY, t)).toMatchObject({
      red: 'running',
      wide: {
        label: 'Hoy toca',
        title: 'Suave, 4\u00a0km',
        text: 'A un ritmo en el que puedas conversar',
        line: ['Salida 2 de 3 de la semana', ''],
        parts: [
          [1, 1],
          [0, 1],
          [0, 1],
        ],
        buttons: [{ kind: 'grabar', label: 'Grabar', url: 'gym://grabar?deporte=running' }],
      },
      medium: { text: 'A ritmo tranquilo', parts: [] },
      square: { title: 'Suave,\n4\u00a0km' },
    });
  });

  it('en los otros deportes lo normal dice cuál es', () => {
    const wide = (id: OutingSportId) => outingCard([of(id, [plan(MONDAY)])], MONDAY, t).wide;
    expect([wide('caminata').title, wide('ciclismo').title]).toEqual(['Caminata, 4\u00a0km', 'Ciclismo, 4\u00a0km']);
    expect(wide('caminata').text).toBe('A paso cómodo');
  });

  it('ya hecha dice cómo fue y cuál sigue, o que la semana está completa', () => {
    const monday = plan(MONDAY, 'hecha');
    const run = (...planned: WeekOuting[]) => outingCard([of('running', planned, [out(MONDAY)])], MONDAY, t);
    expect(run(monday, long)).toMatchObject({
      wide: {
        label: 'Saliste hoy',
        title: '4,1\u00a0km',
        text: '22:40, a 5:32 por km',
        line: ['Próxima: ', 'sábado, 6 km'],
        then: null,
      },
      medium: { text: 'en 22:40' },
      square: { under: '1 de 2 salidas' },
      bar: { side: { when: 'Semana', name: '1 de 2' } },
    });
    expect(run(monday).wide.line).toEqual(['', 'Semana completa']);
  });

  it('ya hecha y sin plan dice cuánto lleva en la semana', () => {
    const card = outingCard([of('running', [], [out(MONDAY), out(TUESDAY)])], TUESDAY, t);
    expect(card).toMatchObject({
      wide: { then: { when: 'Esta semana', name: '8,2\u00a0km en 2 salidas' }, parts: [], line: ['', ''] },
      square: { then: { name: '8,2\u00a0km' }, under: '' },
      bar: { side: { when: 'Semana', name: '8,2\u00a0km' } },
    });
  });

  it('con el dibujo del recorrido si lo hay, y si no con el deporte', () => {
    const s = of('running', [], [out(MONDAY)]);
    expect(outingCard([s], MONDAY, t).wide.corner).toEqual({ what: 'running', size: 44 });
    expect(outingCard([{ ...s, route: [[0, 0, 9, 9]] }], MONDAY, t)).toMatchObject({
      wide: { corner: { what: 'recorrido', size: 128 } },
      route: [[0, 0, 9, 9]],
    });
  });

  it('si no toca dice cuándo es la próxima y cómo va la semana', () => {
    const all = [of('running', [plan(MONDAY, 'hecha'), long])];
    expect(outingCard(all, TUESDAY, t)).toMatchObject({
      red: null,
      wide: {
        label: 'Próxima salida',
        title: 'Sábado',
        strong: 'Larga, 6\u00a0km',
        line: ['1 de 2 salidas esta semana', ''],
      },
      square: { label: 'Próxima', under: '1 de 2 salidas' },
      bar: { title: 'Sábado: Larga, 6\u00a0km', text: 'Hoy no te toca salir' },
      small: { title: 'Sábado', text: '6 km' },
    });
    expect(outingCard(all, addDays(SATURDAY, -1), t).wide.title).toBe('Mañana');
  });

  it('sin plan pregunta si sale, con el deporte de la última, y ofrece armar uno', () => {
    const all = [of('running', []), of('ciclismo', [], [out(MONDAY, 5200)]), of('caminata', [])];
    const card = outingCard(all, TUESDAY, t);
    expect(card).toMatchObject({
      red: null,
      wide: { title: '¿Sales hoy?', text: 'La última: 5,2\u00a0km, ayer', corner: { what: 'ciclismo' } },
      medium: { text: 'La última: 5,2\u00a0km' },
      small: { title: 'Grabar salida' },
    });
    expect(card.wide.buttons.map((b) => b.url)).toEqual([
      'gym://grabar?deporte=ciclismo',
      'gym://plan?deporte=ciclismo',
    ]);
    expect(outingCard(all, addDays(MONDAY, 9), t).wide.text).toBe('La última: 5,2\u00a0km, hace 9 días');
    const none = OUTING_SPORTS.map((s) => of(s.id, []));
    expect(outingCard(none, MONDAY, t).wide.text).toBe('');
  });
});

it('el dibujo de un recorrido cabe en su cuadro, sin deformarse y sin decir dónde fue', () => {
  const path = [0, 1, 2].map((i) => ({ lat: 60 + i * 0.01, lon: 10 + i * 0.01 }));
  const [line] = outlineOf([path])!;
  expect([line[1], line.at(-1)]).toEqual([1000, 0]);
  // A 60 grados, un grado de ancho mide la mitad que uno de alto.
  expect(line[4]).toBeGreaterThan(480);
  expect(line[4]).toBeLessThan(520);
  expect(outlineOf([Array.from({ length: 5000 }, (_, i) => ({ lat: i / 1e4, lon: 0 }))])![0].length).toBeLessThan(260);
  expect(outlineOf([])).toBeNull();
  expect(outlineOf([[path[0], path[0]]])).toBeNull();
});

describe('tu semana', () => {
  const byDate: Record<string, SportId[]> = { [MONDAY]: ['gym'], [TUESDAY]: ['gym', 'running', 'ciclismo'] };
  const gym = (planned: string[], complete = false, fixed = true): GymWeek => ({ planned, complete, fixed });

  it('cada día dice sus deportes, y el de descanso no parece perdido', () => {
    const week = weekFace(WEDNESDAY, byDate, gym([MONDAY, TUESDAY, SATURDAY]), [], t);
    expect(week).toMatchObject({
      count: '2 días activos',
      number: '2',
      unit: 'días',
      sports: ['gym', 'running', 'ciclismo'],
    });
    expect(week.days.map((d) => d.icons.join('+'))).toEqual(['gym', 'gym+running', 'moon', '', '', '', '']);
    expect(week.days[2]).toMatchObject({ today: true, active: false });
    expect(week.complete).toBeNull();
  });

  it('un día que tocaba y no se hizo queda vacío; sin nada planeado no hay descansos', () => {
    const icons = (g: GymWeek | null) => weekFace(WEDNESDAY, {}, g, [], t).days.map((d) => d.icons[0] ?? '');
    const missed = weekFace(WEDNESDAY, {}, gym([MONDAY, SATURDAY]), [], t).days.map((d) => d.missed);
    expect(missed).toEqual([true, false, false, false, false, false, false]);
    expect(icons(gym([MONDAY, SATURDAY]))).toEqual(['', 'moon', 'moon', '', '', '', '']);
    expect(icons(null)).toEqual(['', '', '', '', '', '', '']);
    // En ciclo solo se sabe lo de hoy.
    expect(icons(gym([SATURDAY], false, false))).toEqual(['', '', 'moon', '', '', '', '']);
  });

  it('está completa cuando se hizo todo lo que tocaba, en todos los deportes', () => {
    const face = (g: GymWeek | null, ...o: SportOutings[]) => weekFace(TUESDAY, byDate, g, o, t);
    const done = gym([MONDAY, TUESDAY], true);
    expect(face(done)).toMatchObject({
      title: 'Semana completa',
      count: '2 días activos',
      complete: { short: 'Completa' },
    });
    expect(face(done).days.map((d) => d.icons[0])).toEqual(['gym', 'gym', 'moon', 'moon', 'moon', 'moon', 'moon']);
    expect(face(done, of('running', [plan(TUESDAY, 'hecha')])).complete).not.toBeNull();
    for (const status of ['pendiente', 'corta', 'saltada'] as const)
      expect(face(done, of('running', [plan(SATURDAY, status)])).complete).toBeNull();
    expect(face(gym([MONDAY, TUESDAY], false)).complete).toBeNull();
    expect(face(null).complete).toBeNull();
  });
});
