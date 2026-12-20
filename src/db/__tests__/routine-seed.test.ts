import {
  type Routine,
  dayForDate,
  formatEffort,
  formatRest,
  formatSetsReps,
  nextTrainingDay,
  proposedOption,
  toBlocks,
  weekdayOf,
} from '@/domain/routine';

import { CATALOG_SEED } from '../catalog-seed';
import { ARNOLD_SPLIT } from '../routine-seed';

const names = new Map(CATALOG_SEED.map((e) => [e.id, e.name]));

// Construye la rutina tal como la devolvería la base de datos.
const routine: Routine = {
  id: ARNOLD_SPLIT.id,
  name: ARNOLD_SPLIT.name,
  mode: 'semanal',
  days: ARNOLD_SPLIT.days.map((d) => ({
    id: d.id,
    name: d.name,
    weekday: d.weekday,
    exercises: d.exercises.map((e, i) => ({
      ...e,
      restSec: null,
      id: `${d.id}.${i + 1}`,
      options: e.options.map((id) => ({ exerciseId: id, exerciseName: names.get(id) ?? '?' })),
    })),
  })),
};

const day = (n: number) => routine.days[n - 1];
const firstNames = (n: number) => day(n).exercises.map((e) => e.options[0].exerciseName);

describe('rutina Arnold Split', () => {
  it('solo usa ejercicios que existen en el catálogo', () => {
    for (const d of ARNOLD_SPLIT.days)
      for (const e of d.exercises) for (const id of e.options) expect(names.has(id)).toBe(true);
  });

  it('tiene seis días de lunes a sábado y el domingo libre', () => {
    expect(routine.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('el día 1 empieza con press banca y el día 4 con press sentado, sin banca', () => {
    expect(firstNames(1)[0]).toBe('Press banca');
    expect(firstNames(4)[0]).toBe('Press sentado en máquina');
    expect(firstNames(4)).not.toContain('Press banca');
    expect(firstNames(4)).toEqual(firstNames(1).slice(1));
  });

  it('respeta series, repeticiones, esfuerzo y descanso del plan', () => {
    const banca = day(1).exercises[0];
    expect(formatSetsReps(banca)).toBe('4 × 4–6');
    expect(formatEffort(banca.effort)).toBe('1–2 en reserva');
    expect(formatRest(banca.restMinSec, banca.restMaxSec)).toBe('2–3 min');

    const sentado = day(1).exercises[1];
    expect(formatEffort(sentado.effort)).toBe('Al fallo');
    expect(formatRest(sentado.restMinSec, sentado.restMaxSec)).toBe('1–1,5 min');

    const martillo = day(2).exercises.find((e) => e.options[0].exerciseId === 'curl-martillo');
    expect(martillo && formatSetsReps(martillo)).toBe('3 × 10');
  });

  it('agrupa la biserie de tríceps del día 2 en un solo bloque', () => {
    const blocks = toBlocks(day(2).exercises);
    expect(blocks).toHaveLength(7);
    expect(blocks[1].kind).toBe('biserie');
    expect(blocks[1].items.map((e) => e.options[0].exerciseId)).toEqual([
      'patada-burro-sobre-cabeza',
      'extension-triceps-polea',
    ]);
  });

  it('alterna hip thrust y peso muerto rumano: día 3 uno, día 6 el otro', () => {
    const d3 = day(3).exercises[2];
    const d6 = day(6).exercises[2];
    expect(d3.optionMode).toBe('alternar');
    expect(proposedOption(d3).exerciseId).toBe('hip-thrust');
    expect(proposedOption(d6).exerciseId).toBe('peso-muerto-rumano');
    // Con historial, propone el que no se hizo la última vez.
    expect(proposedOption(d6, 'peso-muerto-rumano').exerciseId).toBe('hip-thrust');
  });

  it('en opciones a elegir propone la última hecha', () => {
    const remo = day(1).exercises[6];
    expect(remo.options.map((o) => o.exerciseId)).toEqual(['remo-sentado-polea', 'pull-over']);
    expect(proposedOption(remo).exerciseId).toBe('remo-sentado-polea');
    expect(proposedOption(remo, 'pull-over').exerciseId).toBe('pull-over');
  });
});

describe('qué toca hoy', () => {
  // 14–20 de diciembre de 2026: lunes a domingo.
  const date = (d: number) => new Date(2026, 11, d, 9, 0);

  it('lunes es día 1 y sábado día 6', () => {
    expect(weekdayOf(date(14))).toBe(1);
    expect(dayForDate(routine, date(14))?.name).toBe('Día 1 – Pecho/Espalda');
    expect(dayForDate(routine, date(19))?.name).toBe('Día 6 – Pierna');
  });

  it('el domingo es descanso y lo siguiente es el día 1, mañana', () => {
    expect(weekdayOf(date(20))).toBe(7);
    expect(dayForDate(routine, date(20))).toBeNull();
    expect(nextTrainingDay(routine, date(20))).toMatchObject({ day: { name: 'Día 1 – Pecho/Espalda' }, inDays: 1 });
  });

  it('el sábado, lo siguiente es el lunes, en dos días', () => {
    expect(nextTrainingDay(routine, date(19))).toMatchObject({ day: { weekday: 1 }, inDays: 2 });
  });
});

describe('formatos', () => {
  it('descansos en minutos o segundos', () => {
    expect(formatRest(120, 180)).toBe('2–3 min');
    expect(formatRest(60, 90)).toBe('1–1,5 min');
    expect(formatRest(90, 90)).toBe('1,5 min');
    expect(formatRest(45, 60)).toBe('45–60 s');
  });
});
