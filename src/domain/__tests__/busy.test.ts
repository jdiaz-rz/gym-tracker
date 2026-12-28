import { CATALOG_SEED } from '@/db/catalog-seed';

import { type Candidate, replacementsFor, startFor } from '../busy';
import { type EaseVariant, machineEases } from '../machine-ease';
import type { Person, RankSet } from '../ranks';

const ALL: Candidate[] = CATALOG_SEED.flatMap((e) =>
  e.variants.map((v, i) => ({
    id: v.id,
    exerciseId: e.id,
    muscle: e.primaryMuscle,
    kind: e.kind,
    timed: e.timed === true,
    equipment: v.equipment,
    lift: v.id,
    isDefault: i === 0,
    last: null,
  })),
);
const pick = (id: string, done: Record<string, string> = {}, options: string[] = [], skip: string[] = []) => {
  const all = ALL.map((v) => ({ ...v, last: done[v.id] ?? null }));
  return replacementsFor(
    all.find((v) => v.id === id)!,
    all,
    { options, skip: new Set(skip) },
  );
};
const ids = (list: Candidate[]) => list.map((v) => v.id);

describe('reemplazos cuando está ocupada', () => {
  it('primero el mismo ejercicio con otro equipo, dos como mucho, y luego uno casi igual', () => {
    const found = pick('press-banca.barra', {
      'press-banca.maquina': '2026-12-01',
      'press-inclinado.smith': '2026-12-02',
    });
    expect(ids(found)).toEqual(['press-banca.maquina', 'press-banca.mancuernas', 'press-inclinado.smith']);
  });

  it('entre parecidos va primero lo que se hizo hace menos, y de cada ejercicio solo una variante', () => {
    const done = { 'press-declinado.maquina': '2026-12-01', 'press-inclinado.barra': '2026-12-10' };
    expect(ids(pick('press-pecho-sentado.maquina', done))).toEqual([
      'press-inclinado.barra',
      'press-declinado.maquina',
      'press-banca.barra',
    ]);
  });

  it('no propone lo que ya está hoy ni lo que molesta', () => {
    const found = pick('press-pecho-sentado.maquina', {}, [], ['press-banca', 'press-inclinado']);
    expect(found.map((v) => v.exerciseId)).not.toEqual(expect.arrayContaining(['press-banca']));
    expect(found[0].exerciseId).toBe('press-declinado');
  });

  it('si la polea o la Smith está ocupada, no propone otra cosa en la misma', () => {
    for (const v of ALL.filter((x) => x.equipment === 'polea' || x.equipment === 'smith'))
      expect(pick(v.id).filter((o) => o.equipment === v.equipment)).toEqual([]);
  });

  it('las otras opciones de la rutina van antes que un parecido', () => {
    expect(pick('press-pecho-sentado.maquina', {}, ['peck-deck'])[0].exerciseId).toBe('peck-deck');
  });

  it('nunca repite, nunca se propone a sí mismo y siempre es del músculo o casi igual', () => {
    for (const v of ALL) {
      const found = pick(v.id);
      expect(found.length).toBeLessThanOrEqual(3);
      expect(new Set(ids(found)).size).toBe(found.length);
      expect(ids(found)).not.toContain(v.id);
    }
  });
});

describe('con qué peso empezar', () => {
  const him: Person = { sex: 'hombre', birthDate: null, weights: [{ date: '2026-01-01', kg: 74 }] };
  const variants: EaseVariant[] = ALL.map((v) => ({ ...v, manual: null }));
  const set = (variantId: string, weightKg: number, reps: number, date = '2026-12-20'): RankSet => ({
    variantId,
    lift: variantId,
    date,
    weightKg,
    reps,
  });
  const start = (to: string, sets: RankSet[], wanted = { min: 8, max: 12 }) =>
    startFor(
      variants.find((v) => v.id === to)!,
      wanted,
      { variants, sets, person: him, eases: machineEases(variants, sets, him) },
    );

  it('sale de un movimiento parecido antes que de otro del músculo', () => {
    const s = start('press-inclinado.barra', [
      set('press-banca.barra', 60, 10),
      set('aperturas.mancuernas', 12, 10, '2026-12-22'),
    ]);
    expect(s?.other.id).toBe('press-banca.barra');
    expect(s!.kg).toBeGreaterThan(30);
    expect(s!.kg).toBeLessThan(60);
  });

  it('si tocan más repeticiones que las que se hicieron, propone menos peso', () => {
    const five = start('press-inclinado.barra', [set('press-banca.barra', 60, 5)], { min: 5, max: 6 })!;
    const ten = start('press-inclinado.barra', [set('press-banca.barra', 60, 5)], { min: 10, max: 12 })!;
    expect([five.reps, ten.reps]).toEqual([5, 10]);
    expect(ten.kg).toBeLessThan(five.kg);
  });

  it('sin nada con qué comparar, o si ya se ha hecho, no dice nada', () => {
    expect(start('press-inclinado.barra', [])).toBeNull();
    expect(start('press-inclinado.barra', [set('sentadilla.barra', 80, 8)])).toBeNull();
    expect(
      start('press-inclinado.barra', [set('press-inclinado.barra', 40, 8), set('press-banca.barra', 60, 8)]),
    ).toBeNull();
  });

  it('en dominadas y fondos no se dice', () => {
    expect(start('dominadas.corporal', [set('jalon-pecho.barra', 60, 10)])).toBeNull();
  });
});
