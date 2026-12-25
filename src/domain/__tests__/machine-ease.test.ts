import { CATALOG_SEED } from '@/db/catalog-seed';

import { isMachine } from '../catalog';
import {
  type Ease,
  type EaseVariant,
  factorFor,
  factorInto,
  hintFor,
  lastBest,
  machineEases,
  referenceFor,
  sameEffort,
} from '../machine-ease';
import { MACHINE_ONLY, RANK_LIFTS } from '../rank-lifts';
import { type Person, type RankSet, kgAt, muscleRanks, placeOf, rankSteps } from '../ranks';

const him: Person = { sex: 'hombre', birthDate: null, weights: [{ date: '2026-01-01', kg: 74 }] };
const FACTORY: EaseVariant[] = CATALOG_SEED.flatMap((e) =>
  e.variants.map((v) => ({ id: v.id, exerciseId: e.id, muscle: e.primaryMuscle, lift: v.id, manual: null })),
);
const get = (id: string, more: EaseVariant[] = []) => [...FACTORY, ...more].find((v) => v.id === id)!;
const copy = (id: string, of: string, manual: number | null = null): EaseVariant => ({ ...get(of), id, manual });
const set = (variantId: string, date: string, weightKg: number, reps: number, lift = variantId): RankSet => ({
  variantId,
  date,
  weightKg,
  reps,
  lift,
});
const know = (sets: RankSet[], more: EaseVariant[] = []) => {
  const variants = [...FACTORY, ...more];
  return { variants, sets, person: him, eases: machineEases(variants, sets, him) };
};
const near = (e: Ease, factor: number) => expect(e.factor).toBeCloseTo(factor, 2);

const bench = set('press-banca.barra', '2026-12-14', 65, 5);
const press = set('press-banca.maquina', '2026-12-16', 80, 8);

describe('cuánto cuesta el peso en una máquina', () => {
  it('pasar de carga a posición y volver da la misma carga, también después de rubí', () => {
    const steps = rankSteps('press-banca.barra', him, '2026-12-22')!;
    for (const kg of [5, 40, steps[0], 80, 120, steps[5], 200]) expect(kgAt(placeOf(kg, steps), steps)).toBeCloseTo(kg);
  });

  it('se mide con peso libre de las mismas semanas', () => {
    const k = know([bench, press]);
    const e = k.eases['press-banca.maquina'];
    expect(e).toMatchObject({ how: 'libre', trusted: true, weeks: 1, against: 'press-banca.barra' });
    near(e, 101.33 / (75.83 * 1.1));
    // 80 × 8 en la máquina son 101,3 para una; con barra se hicieron 75,8.
    expect(sameEffort(press, get('press-banca.barra'), k)).toBeCloseTo(59.87, 1);
    expect(sameEffort(bench, get('press-banca.maquina'), k)).toBeCloseTo(86.86, 1);
  });

  it('no compara con lo de hace más de 4 semanas', () => {
    const e = know([{ ...bench, date: '2026-11-01' }, press]).eases['press-banca.maquina'];
    expect(e).toMatchObject({ how: 'tipica', factor: 1, trusted: false });
  });

  it('un día flojo no mueve la medida', () => {
    const weeks = ['2026-11-30', '2026-12-07', '2026-12-14'];
    const day = (d: string, kg: number) => set('press-banca.maquina', d, kg, 8);
    const good = know([bench, ...weeks.map((d) => day(d, 80))]).eases['press-banca.maquina'];
    const odd = know([bench, day(weeks[0], 80), day(weeks[1], 40), day(weeks[2], 80)]).eases['press-banca.maquina'];
    expect(odd.factor).toBeCloseTo(good.factor);
    expect(good.weeks).toBe(3);
  });

  it('sin el mismo movimiento usa otro del mismo músculo, y prefiere el mismo si lo hay', () => {
    const squat = set('sentadilla.barra', '2026-12-15', 80, 5);
    const ext = set('extension-cuadriceps.maquina', '2026-12-16', 90, 12);
    expect(know([squat, ext]).eases['extension-cuadriceps.maquina']).toMatchObject({ how: 'parecido', trusted: true });
    const fly = set('aperturas.mancuernas', '2026-12-15', 14, 12);
    const deck = set('peck-deck.maquina', '2026-12-16', 50, 12);
    expect(know([bench, deck]).eases['peck-deck.maquina'].how).toBe('parecido');
    expect(know([bench, fly, deck]).eases['peck-deck.maquina']).toMatchObject({
      how: 'libre',
      against: 'aperturas.mancuernas',
    });
  });

  it('dos máquinas del mismo ejercicio se comparan entre sí', () => {
    const other = copy('azul', 'abductor.maquina');
    const sets = [set('abductor.maquina', '2026-12-14', 50, 12), set('azul', '2026-12-16', 30, 12, 'abductor.maquina')];
    const k = know(sets, [other]);
    expect(k.eases.azul).toMatchObject({ how: 'hermana', trusted: false, against: 'abductor.maquina' });
    near(k.eases.azul, 0.6);
    expect(sameEffort(sets[1], get('abductor.maquina'), k)).toBeCloseTo(50);
    // Para el rango, las dos valen lo mismo.
    const ranks = (list: RankSet[]) =>
      muscleRanks(
        list.map((s) => ({ ...s, muscle: 'abductores' as const })),
        him,
        k.eases,
      ).abductores;
    expect(ranks([sets[1]])?.score).toBeCloseTo(ranks([sets[0]])!.score);
  });

  it('sin peso libre, cuadrar dos máquinas a mano ajusta la copia y no la de fábrica', () => {
    const other = copy('dura', 'abductor.maquina');
    const easy = set('abductor.maquina', '2026-12-14', 50, 12);
    const before = know([easy], [other]);
    expect(hintFor(other, before)).toEqual({ kind: 'nueva' });
    // «50 kg de la primera me cuestan como 30 aquí», sin haberla usado.
    const manual = factorInto(easy, get('abductor.maquina'), other, 30, before)!;
    expect(manual).toBeCloseTo(0.6);
    const fixed = copy('dura', 'abductor.maquina', manual);
    const k = know([easy], [fixed]);
    expect(k.eases['abductor.maquina'].factor).toBe(1);
    expect(hintFor(fixed, k)).toMatchObject({ kind: 'empezar', rough: false });
    expect(sameEffort(easy, fixed, k)).toBeCloseTo(30);
    expect(hintFor(get('abductor.maquina'), k)).toMatchObject({ kind: 'igual', other: { id: 'dura' } });
    // Con el rango, 30 kg en la dura valen lo mismo que 50 en la otra.
    const score = (s: RankSet) => muscleRanks([{ ...s, muscle: 'abductores' }], him, k.eases).abductores!.score;
    expect(score(set('dura', '2026-12-20', 30, 12, 'abductor.maquina'))).toBeCloseTo(score(easy));
  });

  it('la que se compara con una ya medida también queda medida', () => {
    const other = copy('roja', 'press-banca.maquina');
    // La roja se usó cuando ya no había press con barra cerca.
    const sets = [
      { ...bench, date: '2026-10-05' },
      { ...press, date: '2026-10-19' },
      { ...press, date: '2026-11-16' },
      set('roja', '2026-11-18', 40, 8, 'press-banca.maquina'),
    ];
    const { eases } = know(sets, [other]);
    expect(eases.roja).toMatchObject({ how: 'hermana', trusted: true });
    expect(eases.roja.factor).toBeCloseTo(eases['press-banca.maquina'].factor / 2);
  });

  it('en un ejercicio propio, dos máquinas se comparan por sus series', () => {
    const mine = (id: string): EaseVariant => ({ id, exerciseId: 'mio', muscle: 'pecho', lift: id, manual: null });
    const k = know([set('a', '2026-12-14', 60, 10), set('b', '2026-12-16', 30, 10)], [mine('a'), mine('b')]);
    expect(sameEffort(set('a', '2026-12-14', 60, 10), mine('b'), k)).toBeCloseTo(30);
  });

  it('corregirla a mano deja la carga que se dijo', () => {
    for (const [own, to] of [
      [press, 'press-banca.barra'],
      [set('jalon-pecho.ancho', '2026-12-16', 70, 8), 'dominadas.corporal'],
      [set('extension-cuadriceps.maquina', '2026-12-16', 60, 10), 'sentadilla.barra'],
    ] as const) {
      const v = get(own.variantId);
      const k = know([bench, own]);
      const manual = factorFor(own, v, get(to), 50, k)!;
      const fixed = {
        ...k,
        eases: machineEases(
          k.variants.map((x) => (x.id === v.id ? { ...x, manual } : x)),
          k.sets,
          him,
        ),
      };
      expect(fixed.eases[v.id]).toMatchObject({ how: 'mano', trusted: true });
      expect(sameEffort(own, get(to), fixed)).toBeCloseTo(50);
    }
  });

  it('toda máquina con rango tiene con qué medirse, menos la de los músculos sin peso libre', () => {
    const none = FACTORY.filter((v) => RANK_LIFTS[v.id]?.source === 'maquina' && !referenceFor(v, FACTORY));
    expect(new Set(none.map((v) => v.muscle))).toEqual(new Set(MACHINE_ONLY));
    const of = (id: string) => referenceFor(get(id), FACTORY)?.id;
    expect(of('press-inclinado.maquina')).toBe('press-inclinado.barra');
    expect(of('jalon-pecho.ancho')).toBe('dominadas.corporal');
    expect(of('extension-cuadriceps.maquina')).toBe('sentadilla.barra');
    expect(of('remo-t.maquina')).toBe('remo-t.landmine');
    expect(CATALOG_SEED.flatMap((e) => e.variants).some((v) => isMachine(v.equipment))).toBe(true);
  });
});

describe('la medida en los rangos', () => {
  const ranked = (sets: RankSet[]) =>
    muscleRanks(
      sets.map((s) => ({ ...s, muscle: 'pecho' as const })),
      him,
      know(sets).eases,
    ).pecho!;

  it('recién medida da el mismo rango que el peso libre', () => {
    expect(ranked([bench, press]).score).toBeCloseTo(ranked([bench]).score);
  });

  it('después sigue contando sola y puede pasar de oro', () => {
    const later = ['2027-02-01', '2027-02-08', '2027-02-15'].map((d) => set('press-banca.maquina', d, 130, 8));
    const now = ranked([bench, press, ...later]);
    expect(now).toMatchObject({ source: 'medida', top: 'rubi', best: { weightKg: 130 } });
    expect(['esmeralda', 'diamante']).toContain(now.rank);
  });

  it('sin medir, no pasa de oro ni reemplaza al peso libre', () => {
    const far = { ...bench, date: '2026-01-05' };
    expect(ranked([far, press]).best.variantId).toBe('press-banca.barra');
    expect(ranked([{ ...press, weightKg: 200 }])).toMatchObject({ rank: 'oro', source: 'maquina' });
  });
});

describe('qué se dice al elegir variante', () => {
  const machine = get('press-banca.maquina');
  const bar = get('press-banca.barra');

  it('si lo último fue en otra, con cuánto empezar', () => {
    const start = hintFor(machine, know([bench]));
    // Todavía sin medir: lo normal en esa máquina, un 10 % más que con barra.
    expect(start).toMatchObject({ kind: 'empezar', rough: true, set: { weightKg: 65 } });
    expect(start?.kind === 'empezar' && start.kg).toBeCloseTo(71.5);
    expect(hintFor(bar, know([bench, press]))).toMatchObject({ kind: 'empezar', rough: false });
  });

  it('si lo último fue ahí y está medida, a cuánto equivale', () => {
    expect(hintFor(machine, know([bench, press]))).toMatchObject({ kind: 'igual', other: { id: 'press-banca.barra' } });
    expect(hintFor(machine, know([press]))).toBeNull();
  });

  it('de una copia sin usar no inventa nada', () => {
    const red = copy('roja', 'press-banca.maquina');
    expect(hintFor(red, know([press], [red]))).toEqual({ kind: 'nueva' });
    // Tampoco si la otra ya está medida: esta puede costar el doble.
    expect(hintFor(red, know([bench, press], [red]))).toEqual({ kind: 'nueva' });
    // Usada una vez cerca de la otra, ya se sabe.
    const once = set('roja', '2026-12-15', 40, 8, 'press-banca.maquina');
    expect(hintFor(red, know([press, once], [red]))).toMatchObject({ kind: 'empezar', rough: false });
  });

  it('toma la mejor serie de la última vez', () => {
    const sets = [
      press,
      set('press-banca.maquina', '2026-12-20', 60, 8),
      set('press-banca.maquina', '2026-12-20', 70, 8),
    ];
    expect(lastBest('press-banca.maquina', sets, him)?.weightKg).toBe(70);
  });
});
