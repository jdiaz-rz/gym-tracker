import { CATALOG_SEED } from '@/db/catalog-seed';

import { MUSCLES, type Muscle } from '../anatomy';
import { ageOn, dateText, parseBirthDate } from '../profile';
import { MACHINE_ONLY, RANK_LIFTS, rankSource } from '../rank-lifts';
import { RANK_TABLES } from '../rank-tables';
import { type Person, type RankSet, atTop, beatsOf, muscleRanks, nextStep, rankSteps, rankUp } from '../ranks';

const DAY = '2026-12-22';
const him: Person = { sex: 'hombre', birthDate: null, weights: [{ date: '2026-01-01', kg: 74 }] };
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
          const steps = rankSteps(id, { sex, birthDate: null, weights: [{ date: DAY, kg }] }, DAY)!;
          expect(steps).toHaveLength(6);
          steps.forEach((s, i) => expect(s).toBeGreaterThan(i ? steps[i - 1] : 0));
        }
  });

  it('todas las variantes con carga dan rango, menos las asistidas, las de tiempo y las de músculos unidos a otro', () => {
    const all = new Map(CATALOG_SEED.flatMap((e) => e.variants.map((v) => [v.id, v.equipment] as const)));
    const machines = ['maquina', 'polea', 'smith', 'discos'];
    for (const [id, lift] of Object.entries(RANK_LIFTS)) {
      expect(all.has(id)).toBe(true);
      expect(machines.includes(all.get(id)!)).toBe(lift.source === 'maquina');
    }
    const without = CATALOG_SEED.filter((e) => !e.timed && rankSource(e.primaryMuscle) === e.primaryMuscle)
      .flatMap((e) => e.variants.map((v) => v.id))
      .filter((id) => !RANK_LIFTS[id]);
    expect(without.sort()).toEqual([
      'curl-abdomen.suelo',
      'dominadas.asistida',
      'elevacion-piernas.colgado',
      'elevacion-piernas.paralelas',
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
    expect(rankOf(him, 'cuadriceps', hack)?.rank).toBe('oro');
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

  it('cuentan las dos últimas semanas en que se entrenó ese músculo: si baja la fuerza, baja el rango', () => {
    const on = (date: string, kg: number) => set('press-banca.barra', kg, 5, 'pecho', date);
    const best = (...sets: ReturnType<typeof on>[]) => rankOf(him, 'pecho', ...sets)?.best.weightKg;
    // Una serie peor en la misma semana o en la siguiente no lo baja.
    expect(best(on('2026-12-07', 90), on('2026-12-11', 60), on('2026-12-15', 60))).toBe(90);
    // A la tercera semana entrenada, la primera ya no cuenta.
    expect(best(on('2026-12-07', 90), on('2026-12-15', 60), on('2026-12-21', 70))).toBe(70);
    // Un mes sin entrenar no lo borra ni lo baja.
    expect(best(on('2026-11-02', 80), on('2026-11-09', 90))).toBe(90);
    expect(best(on('2026-11-09', 90), on('2026-12-21', 60))).toBe(90);
  });

  it('con peso libre alguna vez, las máquinas no cuentan aunque sean más recientes', () => {
    const bench = set('press-banca.barra', 60, 5, 'pecho', '2026-01-05');
    const machine = ['2026-12-07', '2026-12-14', '2026-12-21'].map((d) =>
      set('press-banca.maquina', 100, 8, 'pecho', d),
    );
    expect(rankOf(him, 'pecho', bench, ...machine)?.best.variantId).toBe('press-banca.barra');
  });

  it('con máquina no se pasa de oro, y ahí no se propone más peso', () => {
    const top = rankOf(him, 'dorsal', set('jalon-pecho.ancho', 150, 12, 'dorsal'))!;
    expect(top).toMatchObject({ rank: 'oro', score: 3 });
    expect(atTop(top)).toBe(true);
    expect(nextStep(top, him, DAY)).toBeNull();
    const low = rankOf(him, 'dorsal', set('jalon-pecho.ancho', 40, 10, 'dorsal'))!;
    expect(atTop(low)).toBe(false);
    expect(nextStep(low, him, DAY)).not.toBeNull();
  });

  it('los que no tienen peso libre llegan hasta rubí con máquina', () => {
    const best = rankOf(him, 'abductores', set('abductor.maquina', 150, 12, 'abductores'))!;
    expect(best).toMatchObject({ rank: 'rubi', top: 'rubi' });
    const gold = rankOf(him, 'aductores', set('aductor.maquina', 60, 12, 'aductores'))!;
    expect(gold.rank).toBe('oro');
    expect(nextStep(gold, him, DAY)?.rank).toBe('esmeralda');
    // Llenar una máquina de 80 kg queda arriba, sin ser lo máximo.
    expect(rankOf(him, 'abductores', set('abductor.maquina', 80, 12, 'abductores'))!.rank).toBe('diamante');
  });

  it('recuerda el rango más alto y cuándo llegó a cada uno', () => {
    const on = (date: string, kg: number) => set('press-banca.barra', kg, 1, 'pecho', date);
    const now = rankOf(
      him,
      'pecho',
      on('2026-12-21', 75),
      on('2026-09-07', 65),
      on('2026-10-05', 75),
      on('2026-10-05', 85),
      on('2026-11-02', 97),
      on('2026-12-14', 80),
    )!;
    // Bajó a plata, pero queda que llegó a esmeralda. De un mismo día queda solo el más alto.
    expect(now.rank).toBe('plata');
    expect(now.reached.map((r) => [r.rank, r.best.date])).toEqual([
      ['bronce', '2026-09-07'],
      ['oro', '2026-10-05'],
      ['esmeralda', '2026-11-02'],
    ]);
  });

  it('cada músculo lleva sus propias semanas', () => {
    const bench = set('press-banca.barra', 90, 5, 'pecho', '2026-11-02');
    const squats = ['2026-12-07', '2026-12-14', '2026-12-21'].map((d) =>
      set('sentadilla.barra', 100, 5, 'cuadriceps', d),
    );
    expect(muscleRanks([bench, ...squats], him).pecho?.best.date).toBe('2026-11-02');
  });

  it('la edad baja la exigencia y nunca la sube', () => {
    const at = (year: number | null) =>
      rankSteps('sentadilla.barra', { ...him, birthDate: year === null ? null : `${year}-01-01` }, DAY)![2];
    expect(at(1998)).toBeCloseTo(at(null));
    expect(at(1966)).toBeLessThan(at(1976));
    for (let y = 1930; y <= 2007; y++) expect(at(y)).toBeLessThanOrEqual(at(null) + 1e-9);
  });

  it('los pequeños toman el rango del grande', () => {
    const ranks = muscleRanks([set('sentadilla.barra', 120, 1, 'cuadriceps')], him);
    expect(ranks.pantorrilla).toEqual(ranks.cuadriceps);
    expect(ranks.abductores).toBeNull();
  });

  it('abdomen, lumbar, abductores y aductores tienen cada uno el suyo', () => {
    const ranks = muscleRanks(
      [
        set('extension-lumbar.maquina', 80, 9, 'lumbar'),
        set('curl-abdomen.maquina', 40, 12, 'abdomen'),
        set('aductor.maquina', 60, 10, 'aductores'),
      ],
      him,
    );
    expect(ranks.lumbar?.best.variantId).toBe('extension-lumbar.maquina');
    expect(ranks.abdomen?.best.variantId).toBe('curl-abdomen.maquina');
    expect(ranks.oblicuos).toEqual(ranks.abdomen);
    expect(ranks.aductores?.best.variantId).toBe('aductor.maquina');
    expect([ranks.abductores, ranks.gluteo, ranks.cuadriceps]).toEqual([null, null, null]);
  });

  it('los que solo dan rango con máquina son esos, y ninguno más', () => {
    const free = new Set(
      CATALOG_SEED.filter((e) => e.variants.some((v) => RANK_LIFTS[v.id] && RANK_LIFTS[v.id].source !== 'maquina')).map(
        (e) => e.primaryMuscle,
      ),
    );
    expect(MUSCLES.filter((m) => rankSource(m) === m && !free.has(m)).sort()).toEqual([...MACHINE_ONLY].sort());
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

describe('fecha de nacimiento', () => {
  const read = (day: string, month: string, year: string) => parseBirthDate({ day, month, year }, '2026-12-23');

  it('con día y mes, quien nació en 2008 entra desde que cumple 18', () => {
    expect(read('5', '3', '1998')).toEqual({ date: '1998-03-05' });
    expect(read('23', '12', '2008')).toEqual({ date: '2008-12-23' });
    expect(read('24', '12', '2008')).toEqual({ problem: 'minor' });
  });

  it('no acepta fechas que no existen o a medias', () => {
    for (const [d, m, y] of [
      ['31', '2', '1998'],
      ['0', '3', '1998'],
      ['5', '13', '1998'],
      ['5', '3', '98'],
      ['5', '', '1998'],
      ['5', '3', '1890'],
      ['5', '3', '2030'],
    ])
      expect(read(d, m, y)).toEqual({ problem: 'invalid' });
  });

  it('cuenta los años cumplidos', () => {
    expect(ageOn('2008-06-15', '2026-06-14')).toBe(17);
    expect(ageOn('2008-06-15', '2026-06-15')).toBe(18);
    expect(dateText('2008-06-05')).toEqual({ day: '5', month: '6', year: '2008' });
  });
});
