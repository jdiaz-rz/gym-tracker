import { es } from '@/i18n/es';

import { type GymImageData, bodyPart, gymImageLayout, gymImageText, readGymLook, statsOf, tonesOf } from '../gym-image';
import type { DayLift } from '../summary';

const lift = (exerciseName: string, weightKg: number, reps: number): DayLift => ({
  exerciseId: exerciseName,
  exerciseName,
  variantId: exerciseName,
  unit: 'kg',
  bodyKg: 0,
  pair: false,
  rule: { kind: 'carga' },
  sets: [
    { weightKg: weightKg - 5, reps },
    { weightKg, reps },
  ],
  before: [],
});
const lifts = Array.from({ length: 12 }, (_, i) => lift(`Ejercicio ${i + 1}`, 60 + i, 8));
const record = (l: DayLift) => ({ lift: l, now: l.sets[1], before: l.sets[0] });
const day: GymImageData = {
  kind: 'dia',
  date: '2026-12-26',
  name: 'Pecho / Espalda',
  sets: 24,
  minutes: 72,
  kg: 13752,
  muscles: ['pecho', 'dorsal'],
  records: lifts.slice(0, 4).map(record),
  rank: null,
  lifts,
};
const month: GymImageData = {
  kind: 'mes',
  year: 2026,
  month: 12,
  days: 22,
  sets: 412,
  minutes: 1500,
  kg: 184320,
  muscles: ['pecho'],
  records: [],
};
const look = readGymLook(null);

describe('lo que dice la imagen', () => {
  it('un entreno: fecha, día, hasta tres récords y los datos', () => {
    const text = gymImageText(day, look, es);
    expect(text.title).toBe('Pecho/Espalda');
    expect(text.kicker).toMatch(/^Sábado/);
    expect(text.linesTitle).toBe('Récords');
    expect(text.lines).toHaveLength(3);
    expect(text.lines[0]).toEqual({ name: 'Ejercicio 1', value: '60 kg × 8' });
    expect(text.stats.map((s) => s.value)).toEqual(['24', '1 h 12 min', expect.stringMatching(/^13.752 kg$/)]);
  });
  it('un mes: los días en grande y las horas sin minutos', () => {
    const text = gymImageText(month, look, es);
    expect(text.big).toEqual({ amount: '22', unit: 'días entrenados' });
    expect(text.stats[1].value).toBe('25 h');
    expect(text.lines).toEqual([]);
    expect(text.linesTitle).toBeNull();
  });
  it('la lista completa reemplaza a los récords, con tope, y no cabe en la cuadrada', () => {
    const all = { ...look, stats: { ...look.stats, list: true } };
    const text = gymImageText(day, all, es);
    expect(text.lines).toHaveLength(10);
    expect(text.lines[9]).toEqual({ name: 'y 3 más', value: '' });
    expect(gymImageText(day, { ...all, shape: 'cuadrada' }, es).lines).toHaveLength(3);
  });
  it('lo que se quita no sale, y solo se ofrece lo que hay', () => {
    const none = { ...look, stats: { ...look.stats, records: false, kg: false } };
    expect(gymImageText(day, none, es).lines).toEqual([]);
    expect(gymImageText(day, none, es).stats).toHaveLength(2);
    expect(statsOf(month, 'historia')).toEqual(['sets', 'time', 'kg']);
    expect(statsOf({ ...day, minutes: 0 }, 'historia')).toEqual(['sets', 'kg', 'records', 'list']);
  });
});

describe('cómo se acomoda', () => {
  it('nada se sale ni se monta, tampoco con todo prendido', () => {
    const all = { ...look, stats: { ...look.stats, list: true } };
    for (const shape of ['historia', 'cuadrada'] as const)
      for (const data of [day, month]) {
        const text = gymImageText(data, { ...all, shape }, es);
        const at = gymImageLayout(shape, text);
        expect(at.body.height).toBeGreaterThan(100);
        expect(at.kickerY).toBeGreaterThan(at.body.y + at.body.height);
        expect(at.titleY).toBeGreaterThan(at.kickerY);
        const ys = at.lines.map((l) => l.y);
        expect([...ys].sort((a, b) => a - b)).toEqual(ys);
        if (ys.length) expect(at.stats.labelY).toBeGreaterThan(ys[ys.length - 1]);
        const { starts, value } = at.stats;
        const last = text.stats.length - 1;
        expect(starts[last] + text.stats[last].value.length * value * 0.6).toBeLessThanOrEqual(at.right + 0.01);
      }
  });
  it('«Series» y «Tiempo» no quedan pegados aunque los números sean cortos', () => {
    const at = gymImageLayout('historia', gymImageText({ ...day, sets: 6, minutes: 45, kg: 2520 }, look, es));
    expect(at.stats.starts[1] - at.stats.starts[0]).toBeGreaterThan('Series'.length * at.stats.label * 0.5 + 15);
  });
  it('un nombre muy largo se corta', () => {
    const long = {
      ...day,
      records: [record(lift('Extensión de tríceps por encima de la cabeza con cuerda', 32.5, 12))],
    };
    const [line] = gymImageLayout('historia', gymImageText(long, look, es)).lines;
    expect(line.name).toMatch(/…$/);
    expect(line.value).toBe('32,5 kg × 12');
  });
});

it('lo guardado y dañado vuelve a lo de fábrica', () => {
  expect(readGymLook('{mal')).toEqual(look);
  expect(readGymLook('{"textColor":"rojo","stats":{"list":true,"sets":3}}')).toEqual({
    ...look,
    stats: { ...look.stats, list: true },
  });
});

it('la mitad del cuerpo y los tonos', () => {
  expect(bodyPart(['pecho', 'biceps'])).toBe('arriba');
  expect(bodyPart(['cuadriceps'])).toBe('abajo');
  expect(bodyPart(['pecho', 'cuadriceps'])).toBe('todo');
  expect(tonesOf('#000000')).toEqual({ base: '#000000', light: '#2E2E2E', shade: '#000000' });
});
