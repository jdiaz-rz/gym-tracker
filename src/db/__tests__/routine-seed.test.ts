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
import { es } from '@/i18n/es';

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
    expect(firstNames(1)[0]).toBe('Press de banca');
    expect(firstNames(4)[0]).toBe('Press de pecho en máquina sentado');
    expect(firstNames(4)).not.toContain('Press de banca');
    // Igual que el lunes sin banca, salvo el remo: el jueves lleva pull-over.
    expect(firstNames(4).map((n) => (n === 'Pullover en polea' ? 'Remo sentado en polea agarre en V' : n))).toEqual(
      firstNames(1).slice(1),
    );
  });

  it('respeta series, repeticiones, esfuerzo y descanso del plan', () => {
    const banca = day(1).exercises[0];
    expect(formatSetsReps(banca)).toBe('4 × 4–6');
    expect(formatEffort(banca.effort, es)).toBe('1–2 en reserva');
    expect(formatRest(banca.restMinSec, banca.restMaxSec, es)).toBe('2–3 min');

    const sentado = day(1).exercises[1];
    expect(formatEffort(sentado.effort, es)).toBe('Al fallo');
    expect(formatRest(sentado.restMinSec, sentado.restMaxSec, es)).toBe('1–1,5 min');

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

  it('un ejercicio por puesto: miércoles hip thrust, sábado peso muerto rumano; lunes remo, jueves pull-over', () => {
    expect(routine.days.every((d) => d.exercises.every((e) => e.options.length === 1))).toBe(true);
    expect(proposedOption(day(3).exercises[2]).exerciseId).toBe('hip-thrust');
    expect(proposedOption(day(6).exercises[2]).exerciseId).toBe('peso-muerto-rumano');
    expect(proposedOption(day(1).exercises[6]).exerciseId).toBe('remo-sentado-polea');
    expect(proposedOption(day(4).exercises[5]).exerciseId).toBe('pull-over');
  });

  it('si un puesto tuviera varias opciones: elegir propone la última hecha y alternar la otra', () => {
    const two = [
      { exerciseId: 'a', exerciseName: 'A' },
      { exerciseId: 'b', exerciseName: 'B' },
    ];
    const elegir = { ...day(1).exercises[6], options: two, optionMode: 'elegir' as const };
    expect(proposedOption(elegir).exerciseId).toBe('a');
    expect(proposedOption(elegir, 'b').exerciseId).toBe('b');
    const alternar = { ...elegir, optionMode: 'alternar' as const };
    expect(proposedOption(alternar, 'a').exerciseId).toBe('b');
  });
});

describe('qué toca hoy', () => {
  // 14–20 de diciembre de 2026: lunes a domingo.
  const date = (d: number) => new Date(2026, 11, d, 9, 0);

  it('lunes es día 1 y sábado día 6', () => {
    expect(weekdayOf(date(14))).toBe(1);
    expect(dayForDate(routine, date(14))?.name).toBe('Pecho/Espalda');
    expect(dayForDate(routine, date(19))?.name).toBe('Pierna');
  });

  it('el domingo es descanso y lo siguiente es el día 1, mañana', () => {
    expect(weekdayOf(date(20))).toBe(7);
    expect(dayForDate(routine, date(20))).toBeNull();
    expect(nextTrainingDay(routine, date(20))).toMatchObject({ day: { name: 'Pecho/Espalda' }, inDays: 1 });
  });

  it('el sábado, lo siguiente es el lunes, en dos días', () => {
    expect(nextTrainingDay(routine, date(19))).toMatchObject({ day: { weekday: 1 }, inDays: 2 });
  });
});

describe('formatos', () => {
  it('descansos en minutos o segundos', () => {
    expect(formatRest(120, 180, es)).toBe('2–3 min');
    expect(formatRest(60, 90, es)).toBe('1–1,5 min');
    expect(formatRest(90, 90, es)).toBe('1,5 min');
    expect(formatRest(45, 60, es)).toBe('45–60 s');
  });
});
