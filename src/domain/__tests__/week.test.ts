import { type Routine, type RoutineDay, type Weekday, cleanDayName } from '../routine';
import {
  addDays,
  basePlan,
  borrowCandidates,
  canSwapTo,
  dayOn,
  missedDays,
  moveTo,
  placeDay,
  planChanges,
  relativeDay,
  setMark,
  shownStatus,
  statusOf,
  swapCandidates,
  swapDates,
  swapIntoToday,
  unplaceDay,
  weekDates,
  weekStartOf,
  withStored,
} from '../week';
import { es } from '@/i18n/es';

// Arnold Split: d1…d6 de lunes a sábado, domingo libre. Semana del lunes 14 de diciembre de 2026.
const day = (n: number): RoutineDay => ({ id: `d${n}`, name: `Día ${n}`, weekday: n as Weekday, exercises: [] });
const routine: Routine = { id: 'r', name: 'R', mode: 'semanal', normalRestSec: 120, days: [1, 2, 3, 4, 5, 6].map(day) };
const MON = '2026-12-14';
const base = basePlan(routine, MON);
const none = new Set<string>();
const dateOf = (plan: typeof base, id: string) => plan.find((p) => p.dayId === id)!.date;

describe('semana', () => {
  it('calcula fechas', () => {
    expect(weekStartOf('2026-12-19')).toBe(MON); // sábado
    expect(weekStartOf('2026-12-20')).toBe(MON); // domingo
    expect(weekStartOf('2026-12-21')).toBe('2026-12-21'); // lunes siguiente
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(relativeDay('2026-12-15', '2026-12-16', es)).toBe('ayer');
    expect(relativeDay('2026-12-14', '2026-12-16', es)).toBe('el lunes');
  });

  it('arma la semana de la rutina y le pone encima los cambios guardados', () => {
    expect(dateOf(base, 'd1')).toBe(MON);
    expect(dateOf(base, 'd6')).toBe('2026-12-19');
    const plan = withStored(base, [{ dayId: 'd2', date: null, mark: 'saltado' }]);
    expect(plan.find((p) => p.dayId === 'd2')).toEqual({ dayId: 'd2', date: null, mark: 'saltado' });
    expect(dateOf(plan, 'd3')).toBe('2026-12-16');
  });

  it('da el estado de cada día', () => {
    const today = '2026-12-16'; // miércoles
    expect(statusOf(base[0], new Set(['d1']), today)).toBe('hecho');
    expect(statusOf(base[1], none, today)).toBe('sin_hacer');
    expect(statusOf(base[2], none, today)).toBe('pendiente');
    expect(statusOf({ ...base[3], mark: 'saltado' }, none, today)).toBe('saltado');
    expect(statusOf({ ...base[1], mark: 'en_parte' }, none, today)).toBe('en_parte');
    expect(missedDays(base, new Set(['d1']), today).map((p) => p.dayId)).toEqual(['d2']);
  });

  it('corre la semana desde hoy: el último pasa al domingo', () => {
    const { plan, dropped } = moveTo(base, 'd4', '2026-12-18', MON); // jueves → viernes
    expect(dropped).toBeNull();
    expect(dateOf(plan, 'd4')).toBe('2026-12-18');
    expect(dateOf(plan, 'd5')).toBe('2026-12-19');
    expect(dateOf(plan, 'd6')).toBe('2026-12-20');
    expect(dayOn(plan, '2026-12-17')).toBeNull(); // el jueves queda libre
    expect(planChanges(base, plan).map((c) => c.dayId)).toEqual(['d4', 'd5', 'd6']);
  });

  it('si ya no cabe, el último queda saltado', () => {
    const once = moveTo(base, 'd4', '2026-12-18', MON).plan;
    const { plan, dropped } = moveTo(once, 'd4', '2026-12-19', MON);
    expect(dropped).toBe('d6');
    expect(plan.find((p) => p.dayId === 'd6')).toEqual({ dayId: 'd6', date: null, mark: 'saltado' });
    expect(dateOf(plan, 'd5')).toBe('2026-12-20');
  });

  it('un día pasado sin hacer se puede traer a hoy corriendo los demás', () => {
    const { plan } = moveTo(base, 'd2', '2026-12-16', MON); // martes sin hacer → miércoles
    expect(dateOf(plan, 'd2')).toBe('2026-12-16');
    expect(dateOf(plan, 'd3')).toBe('2026-12-17');
    expect(dateOf(plan, 'd6')).toBe('2026-12-20');
  });

  it('el domingo libre recibe un día sin correr nada', () => {
    const { plan } = moveTo(base, 'd2', '2026-12-20', MON);
    expect(planChanges(base, plan).map((c) => c.dayId)).toEqual(['d2']);
  });

  it('intercambia hoy con otro día', () => {
    const plan = swapIntoToday(base, 'd5', '2026-12-16'); // miércoles hace el día del viernes
    expect(dateOf(plan, 'd5')).toBe('2026-12-16');
    expect(dateOf(plan, 'd3')).toBe('2026-12-18');
    // Domingo libre: el elegido pasa al domingo y su fecha queda libre.
    const sunday = swapIntoToday(base, 'd6', '2026-12-20');
    expect(dateOf(sunday, 'd6')).toBe('2026-12-20');
    expect(dayOn(sunday, '2026-12-19')).toBeNull();
  });

  it('dice a qué fechas se puede pasar un día al arrastrarlo', () => {
    const today = '2026-12-16';
    const dates = (plan: typeof base, id: string, done = new Set<string>(), locked = false) =>
      weekDates(MON)
        .filter((d) => canSwapTo(plan, id, d, { done, today, locked }))
        .map((d) => Number(d.slice(-2)));
    expect(dates(base, 'd3')).toEqual([17, 18, 19, 20]);
    expect(dates(base, 'd5')).toEqual([16, 17, 19, 20]);
    // Uno que quedó sin hacer solo cabe en una fecha libre; uno hecho no se mueve.
    expect(dates(base, 'd1')).toEqual([20]);
    expect(dates(base, 'd1', new Set(['d1']))).toEqual([]);
    // Con series de hoy, hoy no se toca.
    expect(dates(base, 'd3', new Set(), true)).toEqual([]);
    expect(dates(base, 'd5', new Set(), true)).toEqual([17, 19, 20]);
    // Ni se cae sobre uno hecho antes de tiempo.
    expect(dates(base, 'd5', new Set(['d4']))).toEqual([16, 19, 20]);
    // Uno saltado vuelve si hay lugar, y el que cae sobre él no lo mueve.
    const skipped = setMark(base, 'd4', 'saltado');
    expect(dates(skipped, 'd4')).toEqual([20]);
    expect(dates(skipped, 'd5')).toEqual([16, 17, 19, 20]);
  });

  it('cambia las fechas de dos días', () => {
    const plan = swapDates(base, 'd5', '2026-12-17');
    expect([dateOf(plan, 'd5'), dateOf(plan, 'd4')]).toEqual(['2026-12-17', '2026-12-18']);
    const back = swapDates(setMark(base, 'd4', 'saltado'), 'd4', '2026-12-20');
    expect(dayOn(back, '2026-12-20')?.dayId).toBe('d4');
    expect(dayOn(back, '2026-12-17')).toBeNull();
  });

  it('ofrece para intercambiar solo días que vienen, salvo que hoy sea libre', () => {
    const today = '2026-12-16';
    expect(swapCandidates(base, new Set(['d1']), today).map((p) => p.dayId)).toEqual(['d4', 'd5', 'd6']);
    const skipped = setMark(base, 'd2', 'saltado');
    expect(swapCandidates(skipped, new Set(['d1']), '2026-12-20').map((p) => p.dayId)).toEqual([
      'd2',
      'd3',
      'd4',
      'd5',
      'd6',
    ]);
  });

  it('se pueden sumar ejercicios de días sin hacer o saltados, y un día saltado deja libre su fecha', () => {
    const plan = setMark(base, 'd3', 'saltado');
    expect(dayOn(plan, '2026-12-16')).toBeNull();
    expect(borrowCandidates(plan, new Set(['d1']), '2026-12-17').map((p) => p.dayId)).toEqual(['d2', 'd3']);
    const partial = setMark(plan, 'd2', 'en_parte');
    expect(borrowCandidates(partial, new Set(['d1']), '2026-12-17').map((p) => p.dayId)).toEqual(['d3']);
  });
});

it('con series por hacer el día se muestra en parte, pero cuenta como hecho', () => {
  const done = new Set(['d1', 'd2']);
  const week = { done, partial: new Set(['d2']), today: '2026-12-16' };
  expect(base.slice(0, 4).map((p) => shownStatus(p, week))).toEqual(['hecho', 'en_parte', 'pendiente', 'pendiente']);
  expect(statusOf(base[1], done, week.today)).toBe('hecho');
});

describe('nombre del día', () => {
  it('quita el número del principio y deja el resto igual', () => {
    expect(cleanDayName('Día 4 – Pecho/Espalda')).toBe('Pecho/Espalda');
    expect(cleanDayName('Dia 12 - Pierna')).toBe('Pierna');
    expect(cleanDayName('Pierna B')).toBe('Pierna B');
    expect(cleanDayName('Día 1')).toBe('Día 1');
  });
});

describe('día guardado en la semana', () => {
  const plan = [
    { dayId: 'a', date: '2026-12-14', mark: 'normal' as const },
    { dayId: 'b', date: '2026-12-15', mark: 'normal' as const },
  ];
  it('el día que tocaba queda saltado y vuelve al quitarlo', () => {
    const placed = placeDay(plan, 'g', '2026-12-15', new Set());
    expect(placed).toEqual([
      plan[0],
      { ...plan[1], mark: 'saltado' },
      { dayId: 'g', date: '2026-12-15', mark: 'normal' },
    ]);
    expect(unplaceDay(placed, 'g')).toEqual(plan);
  });
  it('un día hecho no se salta', () => {
    expect(placeDay(plan, 'g', '2026-12-14', new Set(['a']))[0].mark).toBe('normal');
  });
});
