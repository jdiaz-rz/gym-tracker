import { CATALOG_SEED } from '@/db/catalog-seed';

import { MUSCLES, type Muscle } from '../anatomy';
import { parseBirthYear } from '../profile';
import { RANK_LIFTS, rankSource } from '../rank-lifts';
import { RANK_TABLES } from '../rank-tables';
import { type Person, type RankSet, beatsOf, muscleRanks, nextStep, rankSteps, rankUp } from '../ranks';

const DAY = '2026-12-22';
const him: Person = { sex: 'hombre', birthYear: null, weights: [{ date: '2026-01-01', kg: 74 }] };
const set = (variantId: string, weightKg: number, reps: number, muscle: Muscle, date = DAY) => ({
  variantId,
  weightKg,
  reps,
  muscle,
  date,
});
const rankOf = (person: Person, muscle: Muscle, ...sets: (RankSet & { muscle: Muscle })[]) =>
  muscleRanks(sets, person)[muscle];

describe('rangos', () => {
  it('cada rango pide más que el anterior, en todos los ejercicios, pesos y sexos', () => {
    for (const id of Object.keys(RANK_LIFTS))
      for (const sex of ['hombre', 'mujer'] as const)
        for (let kg = 40; kg <= 150; kg += 5) {
          const steps = rankSteps(id, { sex, birthYear: null, weights: [{ date: DAY, kg }] }, DAY)!;
          expect(steps).toHaveLength(6);
          steps.forEach((s, i) => expect(s).toBeGreaterThan(i ? steps[i - 1] : 0));
        }
  });

  it('todas las variantes con carga dan rango, menos las asistidas y las de músculos unidos a otro', () => {
    const all = new Map(CATALOG_SEED.flatMap((e) => e.variants.map((v) => [v.id, v.equipment] as const)));
    const machines = ['maquina', 'polea', 'smith', 'discos'];
    for (const [id, lift] of Object.entries(RANK_LIFTS)) {
      expect(all.has(id)).toBe(true);
      expect(machines.includes(all.get(id)!)).toBe(lift.source === 'maquina');
    }
    const without = CATALOG_SEED.filter((e) => rankSource(e.primaryMuscle) === e.primaryMuscle)
      .flatMap((e) => e.variants.map((v) => v.id))
      .filter((id) => !RANK_LIFTS[id]);
    expect(without.sort()).toEqual([
      'dominadas.asistida',
      'elevaciones-frontales.disco',
      'flexiones.corporal',
      'fondos.asistida',
    ]);
  });

  it('todo músculo tiene de dónde sacar rango', () => {
    const ranked = new Set(
      CATALOG_SEED.filter((e) => e.variants.some((v) => RANK_LIFTS[v.id])).map((e) => e.primaryMuscle),
    );
    for (const m of MUSCLES) expect(ranked).toContain(rankSource(m));
  });

  it('usa la tabla del sexo y el peso, con las repeticiones pasadas a fuerza', () => {
    expect(rankSteps('press-banca.barra', him, DAY)).toEqual([...RANK_TABLES.banca.hombre[2].slice(1)]);
    // 90 × 5 son 105 kg: esmeralda va de 95,8 a 107,8.
    expect(rankOf(him, 'pecho', set('press-banca.barra', 90, 5, 'pecho'))?.rank).toBe('esmeralda');
    expect(rankOf(him, 'pecho', set('press-banca.barra', 20, 5, 'pecho'))?.rank).toBe('hierro');
    expect(rankOf(him, 'pecho', set('press-banca.barra', 140, 1, 'pecho'))).toMatchObject({ rank: 'rubi', score: 6 });
    expect(rankOf({ ...him, sex: 'mujer' }, 'pecho', set('press-banca.barra', 60, 1, 'pecho'))?.rank).toBe('esmeralda');
  });

  it('en dominadas y fondos cuenta el cuerpo', () => {
    // 74 kg × 9 son 96,2 kg: justo oro (96).
    expect(rankOf(him, 'dorsal', set('dominadas.corporal', 0, 9, 'dorsal'))?.rank).toBe('oro');
  });

  it('la máquina cuenta solo si no hay peso libre, aunque dé más', () => {
    const hack = set('sentadilla-hack.maquina', 150, 10, 'cuadriceps');
    const squat = set('sentadilla.barra', 80, 5, 'cuadriceps');
    expect(rankOf(him, 'cuadriceps', hack)?.rank).toBe('diamante');
    expect(rankOf(him, 'cuadriceps', hack, squat)).toMatchObject({
      rank: 'plata',
      best: { variantId: 'sentadilla.barra' },
    });
    expect(rankOf(him, 'dorsal', set('dominadas.asistida', 20, 10, 'dorsal'))).toBeNull();
  });

  it('dice a cuántos de cada 100 supera, sin llegar al siguiente antes de tiempo', () => {
    expect([0, 0.5, 1, 3.48, 4.999, 5, 6].map(beatsOf)).toEqual([0, 5, 10, 62, 89, 90, 99]);
  });

  it('las series larguísimas no inflan el rango', () => {
    const long = rankOf(him, 'pecho', set('press-banca.barra', 40, 40, 'pecho'));
    expect(long?.score).toBe(rankOf(him, 'pecho', set('press-banca.barra', 40, 12, 'pecho'))?.score);
  });

  it('queda el mejor de siempre: una serie peor o subir de peso no lo bajan', () => {
    const best = set('press-banca.barra', 90, 5, 'pecho', '2026-06-01');
    const heavier = { ...him, weights: [...him.weights, { date: '2026-12-01', kg: 95 }] };
    expect(rankOf(heavier, 'pecho', best, set('press-banca.barra', 60, 5, 'pecho'))?.best.date).toBe('2026-06-01');
  });

  it('la edad baja la exigencia y nunca la sube', () => {
    const at = (birthYear: number | null) => rankSteps('sentadilla.barra', { ...him, birthYear }, DAY)![2];
    expect(at(1998)).toBeCloseTo(at(null));
    expect(at(1966)).toBeLessThan(at(1976));
    for (let y = 1930; y <= 2007; y++) expect(at(y)).toBeLessThanOrEqual(at(null) + 1e-9);
  });

  it('los pequeños toman el rango del grande', () => {
    const ranks = muscleRanks([set('sentadilla.barra', 120, 1, 'cuadriceps')], him);
    expect(ranks.pantorrilla).toEqual(ranks.cuadriceps);
    expect(ranks.abductores).toBeNull();
  });

  it('dice cuánto falta, en carga o en repeticiones sin lastre', () => {
    const now = rankOf(him, 'pecho', set('press-banca.barra', 90, 5, 'pecho'))!;
    const step = nextStep(now, him, DAY)!;
    expect(step).toMatchObject({ rank: 'diamante', reps: 5 });
    expect(step.weightKg * (1 + 5 / 30)).toBeCloseTo(107.8);
    const few = rankOf(him, 'dorsal', set('dominadas.corporal', 0, 4, 'dorsal'))!;
    // Bronce; plata (88,8 kg) son 6 repeticiones con 74 kg.
    expect(nextStep(few, him, DAY)).toEqual({ rank: 'plata', variantId: 'dominadas.corporal', weightKg: 0, reps: 6 });
    // Oro + 3 más de lo que cuenta: ya toca lastre.
    const many = rankOf(him, 'dorsal', set('dominadas.corporal', 0, 12, 'dorsal'))!;
    expect(nextStep(many, him, DAY)).toMatchObject({ rank: 'esmeralda', reps: 12 });
    const top = rankOf(him, 'pecho', set('press-banca.barra', 140, 1, 'pecho'))!;
    expect(nextStep(top, him, DAY)).toBeNull();
  });

  it('avisa solo al subir', () => {
    const at = (kg: number) => rankOf(him, 'pecho', set('press-banca.barra', kg, 1, 'pecho'));
    expect(rankUp(at(75), at(85))).toBe('oro');
    expect(rankUp(at(83), at(85))).toBeNull();
    expect(rankUp(null, at(85))).toBeNull();
  });
});

test('el año de nacimiento solo se acepta de mayores de edad', () => {
  expect(parseBirthYear('1998', 2026)).toBe(1998);
  expect(parseBirthYear('2008', 2026)).toBeNull();
  expect(parseBirthYear('2007', 2026)).toBe(2007);
  expect(['98', '1890', 'abcd', '', '2030'].map((y) => parseBirthYear(y, 2026))).toEqual(Array(5).fill(null));
});
