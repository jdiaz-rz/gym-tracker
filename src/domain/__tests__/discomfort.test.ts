import { CATALOG_SEED } from '@/db/catalog-seed';

import { FACTORY_JOINTS, partsOf } from '../body-parts';
import {
  type BodyState,
  type Discomfort,
  type Indication,
  adjustSuggestion,
  adviceFor,
  alternatives,
  flagFor,
  needsCheck,
  seeProfessional,
} from '../discomfort';
import type { Suggestion } from '../progression';

const TODAY = '2026-12-21';
const byId = (id: string) => CATALOG_SEED.find((e) => e.id === id)!;
const knee: Discomfort = {
  id: 'd1',
  part: 'rodilla',
  side: 'derecha',
  level: 5,
  since: '2026-12-15',
  note: '',
  checked: '2026-12-15',
  ended: null,
};
const state = (over: Partial<BodyState> = {}): BodyState => ({
  discomforts: [knee],
  overrides: [],
  indications: [],
  ...over,
});

describe('partes del cuerpo', () => {
  it('todos los ejercicios de fábrica tienen sus articulaciones, y no sobra ninguno', () => {
    expect(Object.keys(FACTORY_JOINTS).sort()).toEqual(CATALOG_SEED.map((e) => e.id).sort());
  });

  it('en los propios se estima por los músculos', () => {
    expect(partsOf({ id: 'uuid', primaryMuscle: 'triceps', secondaryMuscles: ['pecho'] })).toEqual([
      'hombro',
      'codo',
      'pecho',
      'triceps',
    ]);
  });
});

describe('molestias', () => {
  it('marca lo que carga la parte, y la persona lo corrige en los dos sentidos', () => {
    expect(flagFor(byId('sentadilla'), state(), TODAY)?.level).toBe(5);
    expect(flagFor(byId('press-banca'), state(), TODAY)).toBeNull();
    const overrides = [
      { discomfortId: 'd1', exerciseId: 'sentadilla', bothers: false },
      { discomfortId: 'd1', exerciseId: 'press-banca', bothers: true },
    ];
    expect(flagFor(byId('sentadilla'), state({ overrides }), TODAY)).toBeNull();
    expect(flagFor(byId('press-banca'), state({ overrides }), TODAY)?.level).toBe(5);
  });

  it('deja de avisar cuando ya pasó', () => {
    expect(flagFor(byId('sentadilla'), state({ discomforts: [{ ...knee, ended: TODAY }] }), TODAY)).toBeNull();
  });

  it('el consejo depende de lo fuerte, y a los 7 días pregunta y a los 14 manda al profesional', () => {
    expect([1, 3, 4, 6, 7, 10].map(adviceFor)).toEqual(['mantener', 'mantener', 'bajar', 'bajar', 'evitar', 'evitar']);
    expect(needsCheck(knee, TODAY)).toBe(false);
    expect(needsCheck(knee, '2026-12-22')).toBe(true);
    expect(seeProfessional(knee, '2026-12-28')).toBeNull();
    expect(seeProfessional(knee, '2026-12-29')).toBe('larga');
    expect(seeProfessional({ ...knee, level: 7 }, TODAY)).toBe('fuerte');
  });

  it('propone cambiarlo por ejercicios del mismo músculo sin avisos', () => {
    const elbow: Discomfort = { ...knee, part: 'espalda_baja', side: null };
    const ids = alternatives(byId('remo-barra'), CATALOG_SEED, state({ discomforts: [elbow] }), TODAY).map((e) => e.id);
    expect(ids).toEqual(['remo-maquina']);
  });
});

describe('indicaciones de un profesional', () => {
  const ind = (i: object) => ({ id: 'i1', until: null, ...i }) as Indication;

  it('no entrenar un músculo frena lo que lo trabaja de principal y avisa si es secundario', () => {
    const s = state({ discomforts: [], indications: [ind({ kind: 'no_musculo', muscle: 'triceps' })] });
    expect(flagFor(byId('press-frances'), s, TODAY)?.stop).not.toBeNull();
    const bench = flagFor(byId('press-banca'), s, TODAY);
    expect(bench?.stop).toBeNull();
    expect(bench?.partial).not.toBeNull();
  });

  it('vale hasta su fecha, ese día incluido', () => {
    const s = state({ discomforts: [], indications: [ind({ kind: 'no_musculo', muscle: 'triceps', until: TODAY })] });
    expect(flagFor(byId('press-frances'), s, TODAY)?.stop).not.toBeNull();
    expect(flagFor(byId('press-frances'), s, '2026-12-22')).toBeNull();
  });
});

describe('peso sugerido con molestias', () => {
  const previous = [{ weightKg: 60, reps: 10 }];
  const up: Suggestion = { kind: 'subir', weightKg: 62.5, fromKg: 60, expectedReps: 8 };
  const base = { previous, level: null, capKg: null, increment: 2.5, unit: 'kg' as const, assisted: false };

  it('leve: no sube; media o fuerte: un 10 % menos, hacia abajo', () => {
    expect(adjustSuggestion(up, base)).toEqual(up);
    expect(adjustSuggestion(up, { ...base, level: 2 })).toMatchObject({ kind: 'mantener', weightKg: 60 });
    // 54 kg no se puede armar con saltos de 2,5: baja a 52,5.
    expect(adjustSuggestion(up, { ...base, level: 5 })).toEqual({ kind: 'molestia', weightKg: 52.5 });
  });

  it('si ya se sugería menos, se queda con lo menor', () => {
    const deload: Suggestion = { kind: 'descarga', weightKg: 50, lighter: true };
    expect(adjustSuggestion(deload, { ...base, level: 5 })).toEqual({ kind: 'molestia', weightKg: 50 });
  });

  it('sin un peso menor útil (0 de lastre o la placa mínima) mantiene', () => {
    for (const weightKg of [0, 2.5]) {
      const keep: Suggestion = { kind: 'mantener', weightKg, why: 'en_rango' };
      const s = adjustSuggestion(keep, { ...base, previous: [{ weightKg, reps: 10 }], level: 5 });
      expect(s).toEqual({ kind: 'mantener', weightKg, why: 'molestia' });
    }
  });

  it('en máquina asistida: leve no quita ayuda; media o fuerte pone un aumento más', () => {
    const less: Suggestion = { kind: 'subir', weightKg: 57.5, fromKg: 60, expectedReps: null };
    const assisted = { ...base, assisted: true };
    expect(adjustSuggestion(less, assisted)).toEqual(less);
    expect(adjustSuggestion(less, { ...assisted, level: 2 })).toMatchObject({ kind: 'mantener', weightKg: 60 });
    expect(adjustSuggestion(less, { ...assisted, level: 5 })).toEqual({ kind: 'molestia', weightKg: 62.5 });
    expect(adjustSuggestion(less, { ...assisted, capKg: 40 })).toEqual(less);
  });

  it('el tope del profesional manda', () => {
    expect(adjustSuggestion(up, { ...base, capKg: 40 })).toEqual({ kind: 'tope', weightKg: 40 });
    expect(adjustSuggestion(up, { ...base, capKg: 40, level: 5 })).toEqual({ kind: 'tope', weightKg: 40 });
    expect(adjustSuggestion(up, { ...base, capKg: 80 })).toEqual(up);
  });
});
