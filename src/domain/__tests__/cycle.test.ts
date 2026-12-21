import { cycleFromWeekdays, cycleToday, upcoming, weekdaysFromCycle } from '../cycle';

// Torso · Pierna · Descanso · Descanso
const DAYS = [
  { id: 'torso', restAfter: 0 },
  { id: 'pierna', restAfter: 2 },
];
const hecho = (date: string, dayId: string) => ({ date, dayId, kind: 'hecho' as const });
const saltado = (date: string, dayId: string) => ({ date, dayId, kind: 'saltado' as const });

describe('modo ciclo', () => {
  it('sin historial toca el primer día', () => {
    expect(cycleToday(DAYS, [], '2026-12-21')).toEqual({ kind: 'dia', dayId: 'torso', dueSince: null });
  });

  it('un día que no se hizo sigue tocando y dice desde cuándo', () => {
    // Torso el lunes; el martes no fue: el miércoles sigue tocando Pierna (desde el martes).
    expect(cycleToday(DAYS, [hecho('2026-12-21', 'torso')], '2026-12-23')).toEqual({
      kind: 'dia',
      dayId: 'pierna',
      dueSince: '2026-12-22',
    });
  });

  it('los descansos cuentan desde el día hecho y después toca el siguiente', () => {
    const ev = [hecho('2026-12-21', 'torso'), hecho('2026-12-23', 'pierna')];
    expect(cycleToday(DAYS, ev, '2026-12-24')).toEqual({ kind: 'descanso', n: 1, of: 2, nextDayId: 'torso' });
    expect(cycleToday(DAYS, ev, '2026-12-25')).toEqual({ kind: 'descanso', n: 2, of: 2, nextDayId: 'torso' });
    expect(cycleToday(DAYS, ev, '2026-12-26')).toEqual({ kind: 'dia', dayId: 'torso', dueSince: null });
    expect(cycleToday(DAYS, ev, '2026-12-28')).toEqual({ kind: 'dia', dayId: 'torso', dueSince: '2026-12-26' });
  });

  it('saltar hoy pasa al siguiente; lo hecho hoy y lo elegido mandan', () => {
    const ev = [hecho('2026-12-21', 'torso'), saltado('2026-12-22', 'pierna')];
    expect(cycleToday(DAYS, ev, '2026-12-22')).toEqual({ kind: 'dia', dayId: 'torso', dueSince: null });
    expect(cycleToday(DAYS, [hecho('2026-12-21', 'pierna')], '2026-12-22', 'torso')).toEqual({
      kind: 'dia',
      dayId: 'torso',
      dueSince: null,
    });
    expect(cycleToday(DAYS, [hecho('2026-12-22', 'pierna')], '2026-12-22', 'torso')).toMatchObject({ dayId: 'pierna' });
  });

  it('lo que sigue da una vuelta completa con los descansos', () => {
    expect(upcoming(DAYS, { kind: 'descanso', n: 2, of: 2, nextDayId: 'torso' })).toEqual([
      { kind: 'descanso' },
      { kind: 'dia', dayId: 'torso' },
      { kind: 'dia', dayId: 'pierna' },
      { kind: 'descanso' },
    ]);
  });

  it('de semanal a ciclo conserva el ritmo, y de vuelta cada día recupera el suyo', () => {
    const week = [
      { id: 'a', weekday: 1 },
      { id: 'b', weekday: 2 },
      { id: 'c', weekday: 4 },
      { id: 'd', weekday: 5 },
    ];
    expect(cycleFromWeekdays(week)).toEqual([
      { id: 'a', restAfter: 0 },
      { id: 'b', restAfter: 1 },
      { id: 'c', restAfter: 0 },
      { id: 'd', restAfter: 2 },
    ]);
    const back = weekdaysFromCycle([...week, { id: 'e', weekday: null }]);
    expect([...back!.entries()]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 4],
      ['d', 5],
      ['e', 3],
    ]);
    expect(weekdaysFromCycle(Array.from({ length: 8 }, (_, i) => ({ id: String(i), weekday: null })))).toBeNull();
  });
});
