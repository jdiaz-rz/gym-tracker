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
  it('si toca hoy va roja, con cómo hacerla y cuántas van', () => {
    const all = [of('running', [plan(MONDAY, 'hecha'), plan(WEDNESDAY), long])];
    expect(outingCard(all, WEDNESDAY, false, t)).toMatchObject({
      red: true,
      icon: 'running',
      big: { label: 'Hoy toca', title: 'Suave, 4\u00a0km', text: 'A un ritmo en el que puedas conversar' },
      progress: { text: '1 de 3 salidas esta semana', parts: [true, false, false] },
      play: { label: 'Grabar', url: 'gym://grabar?deporte=running' },
    });
  });

  it('en los otros deportes lo normal dice cuál es', () => {
    const title = (id: OutingSportId) => outingCard([of(id, [plan(MONDAY)])], MONDAY, false, t).big.title;
    expect([title('caminata'), title('ciclismo')]).toEqual(['Caminata, 4\u00a0km', 'Ciclismo, 4\u00a0km']);
  });

  it('ya hecha dice cómo fue y cuál sigue, o que la semana está completa', () => {
    const first = plan(MONDAY, 'hecha');
    const run = (...planned: WeekOuting[]) => outingCard([of('running', planned, [out(MONDAY)])], MONDAY, false, t);
    expect(run(first, long)).toMatchObject({
      icon: 'check',
      big: { label: 'Listo por hoy', title: '4,1\u00a0km', text: '22:40, a 5:32 min/km' },
      bar: { small: 'en 22:40', side: { when: 'Semana', name: '1 de 2' } },
      progress: { text: 'Próxima: sábado, Larga 6\u00a0km', short: 'Sábado: Larga, 6\u00a0km' },
    });
    expect(run(first).progress).toMatchObject({ text: 'Semana completa, 1 de 1', parts: [true] });
  });

  it('si no toca dice cuándo, y que descansas solo si tampoco hay gimnasio', () => {
    const all = [of('running', [plan(MONDAY, 'hecha'), long])];
    expect(outingCard(all, TUESDAY, false, t)).toMatchObject({
      red: false,
      icon: 'running',
      big: { label: 'Hoy no toca salida', title: 'Sábado:\nLarga, 6\u00a0km' },
      square: { label: 'Próxima', title: 'Sábado', text: 'Larga, 6\u00a0km' },
    });
    expect(outingCard(all, addDays(SATURDAY, -1), true, t)).toMatchObject({
      icon: 'moon',
      sport: 'running',
      big: { label: 'Hoy descansas', title: 'Mañana:\nLarga, 6\u00a0km' },
    });
  });

  it('sin plan ofrece grabar el deporte de la última salida', () => {
    const all = [of('running', []), of('ciclismo', [], [out(MONDAY, 5200)]), of('caminata', [])];
    const card = outingCard(all, TUESDAY, false, t);
    expect(card).toMatchObject({
      red: false,
      icon: 'ciclismo',
      big: { label: 'Sin plan', title: 'Grabar salida' },
      line: 'La última: 5,2\u00a0km, ayer',
      play: { url: 'gym://grabar?deporte=ciclismo' },
    });
    expect(outingCard(all, addDays(MONDAY, 9), false, t).line).toBe('La última: 5,2\u00a0km, hace 9 días');
    expect(
      outingCard(
        OUTING_SPORTS.map((s) => of(s.id, [])),
        MONDAY,
        false,
        t,
      ),
    ).toMatchObject({ line: '' });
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
    expect(week).toMatchObject({ count: '2 días activos', number: '2', sports: ['gym', 'running', 'ciclismo'] });
    expect(week.days.map((d) => d.icons.join('+'))).toEqual(['gym', 'gym+running', 'moon', '', '', '', '']);
    expect(week.days[2]).toMatchObject({ today: true, active: false });
    expect(week.complete).toBeNull();
  });

  it('un día que tocaba y no se hizo queda vacío; sin nada planeado no hay descansos', () => {
    const icons = (g: GymWeek | null) => weekFace(WEDNESDAY, {}, g, [], t).days.map((d) => d.icons[0] ?? '');
    expect(icons(gym([MONDAY, SATURDAY]))).toEqual(['', 'moon', 'moon', '', '', '', '']);
    expect(icons(null)).toEqual(['', '', '', '', '', '', '']);
    // En ciclo solo se sabe lo de hoy.
    expect(icons(gym([SATURDAY], false, false))).toEqual(['', '', 'moon', '', '', '', '']);
  });

  it('está completa cuando se hizo todo lo que tocaba, en todos los deportes', () => {
    const face = (g: GymWeek | null, ...o: SportOutings[]) => weekFace(TUESDAY, byDate, g, o, t);
    const done = gym([MONDAY, TUESDAY], true);
    expect(face(done).complete).toEqual({ title: 'Semana completa', text: '2 entrenos y 2 salidas' });
    expect(face(done).days.map((d) => d.icons[0])).toEqual(['gym', 'gym', 'moon', 'moon', 'moon', 'moon', 'moon']);
    expect(face(done, of('running', [plan(TUESDAY, 'hecha')])).complete).not.toBeNull();
    for (const status of ['pendiente', 'corta', 'saltada'] as const)
      expect(face(done, of('running', [plan(SATURDAY, status)])).complete).toBeNull();
    expect(face(gym([MONDAY, TUESDAY], false)).complete).toBeNull();
    expect(face(null).complete).toBeNull();
  });
});
