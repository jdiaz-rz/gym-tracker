// Cuánto cuesta el mismo peso en cada máquina: se mide con las series de la persona, comparándola con peso libre hecho
// en las mismas semanas o con otra máquina del mismo ejercicio. Funciones puras.
import type { Muscle } from './anatomy';
import { RANK_LIFTS } from './rank-lifts';
import { type Person, type RankSet, kgAt, movesBody, placeOf, rankSteps, strength } from './ranks';
import { addDays, weekStartOf } from './week';

export type EaseVariant = {
  id: string;
  exerciseId: string;
  muscle: Muscle;
  /** La de fábrica a la que se parece (ella misma si es de fábrica): de ahí salen su tabla y su dibujo. */
  lift: string;
  /** Lo que puso la persona a mano, o null si se mide sola. */
  manual: number | null;
  /** Borrada pero con series: cuenta, pero no se propone. */
  archived?: boolean;
};

export type EaseHow = 'mano' | 'libre' | 'parecido' | 'hermana' | 'tipica';

/**
 * `factor`: cuántas veces lo que se levanta normalmente en ese tipo de máquina (1,3 es una que regala un 30 % más).
 * `trusted`: se midió contra peso libre, así que cuenta para el rango como si lo fuera.
 */
export type Ease = {
  factor: number;
  trusted: boolean;
  how: EaseHow;
  /** Con cuántas semanas se midió. */
  weeks: number;
  /** La variante contra la que se midió, o null. */
  against: string | null;
};

/** Días de diferencia, como mucho, entre las dos series que se comparan: después cambia la fuerza. */
export const NEAR_DAYS = 28;
/** Cuentan las últimas semanas comparadas: así la medida se corrige con el tiempo. */
const LAST_WEEKS = 6;
/** Más que esto es un dato mal anotado, no una máquina. */
const LIMITS = [0.4, 2.5] as const;

/** Movimientos lo bastante parecidos para compararlos de verdad. Lo demás del mismo músculo es aproximado. */
const MOVES: RegExp[] = [
  /^press-(banca\.|pecho-sentado|inclinado|declinado)/,
  /^(peck-deck|aperturas|cruce-polea)\b/,
  /^press-militar\./,
  /^elevaciones-frontales\./,
  /^elevaciones-laterales\./,
  /^pajaros\./,
  /^(press-banca-cerrado|fondos)\./,
  /^(extension-sobre-cabeza|extension-triceps-polea|press-frances|patada-burro-sobre-cabeza)\./,
  /^patada-triceps\./,
  /^curl-(barra|martillo|mancuernas|predicador|polea)\./,
  /^(jalon-pecho|dominadas)\./,
  /^pull-over\./,
  /^remo-/,
  /^encogimientos\./,
  /^(sentadilla\.|sentadilla-hack|prensa)/,
  /^(zancadas|sentadilla-bulgara)\./,
  /^hip-thrust\./,
];
export const sameMove = (a: string, b: string) => MOVES.some((m) => m.test(a) && m.test(b));
const family = (lift: string) => lift.split('.')[0];

const isFree = (lift: string) => lift in RANK_LIFTS && RANK_LIFTS[lift].source !== 'maquina';
const isRankedMachine = (lift: string) => RANK_LIFTS[lift]?.source === 'maquina';

type Sets = Map<string, RankSet[]>;

const median = (values: number[]) => {
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
};

/** La mejor serie de cada semana, de la más vieja a la más nueva. */
function weekBests(sets: RankSet[], person: Person): RankSet[] {
  const best = new Map<string, RankSet>();
  for (const s of sets) {
    const week = weekStartOf(s.date);
    const now = best.get(week);
    if (strength(s, person) > (now ? strength(now, person) : 0)) best.set(week, s);
  }
  return [...best.keys()].sort().map((w) => best.get(w)!);
}

/** Lo que se levantaría en `to` con la misma fuerza que en la serie `set`, para 1 repetición, o null si no se sabe. */
function expected(set: RankSet, to: string, person: Person): number | null {
  const from = rankSteps(set.lift ?? set.variantId, person, set.date);
  const steps = rankSteps(to, person, set.date);
  return from && steps ? kgAt(placeOf(strength(set, person), from), steps) : null;
}

type Measure = { factor: number; weeks: number; against: string };

/**
 * Cuánto más se levanta en `v` que lo que dicen las series de `others` (1 es lo mismo). De cada semana de `v` se toma
 * la mejor serie y la mejor de las otras a menos de `NEAR_DAYS`; la medida es la del medio de las últimas semanas, para
 * que un día flojo no la mueva.
 */
function measure(v: EaseVariant, others: EaseVariant[], sets: Sets, person: Person): Measure | null {
  /** De la semana más nueva a la más vieja. */
  const last: { ratio: number; against: string }[] = [];
  const candidates = others.flatMap((o) => sets.get(o.id) ?? []);
  const raw = !(v.lift in RANK_LIFTS);
  for (const own of weekBests(sets.get(v.id) ?? [], person).reverse()) {
    if (last.length === LAST_WEEKS) break;
    const [from, to] = [addDays(own.date, -NEAR_DAYS), addDays(own.date, NEAR_DAYS)];
    let top: { kg: number; against: string } | null = null;
    for (const s of candidates) {
      if (s.date < from || s.date > to) continue;
      const kg = raw ? strength(s, person) : expected(s, v.lift, person);
      if (kg !== null && kg > (top?.kg ?? 0)) top = { kg, against: s.variantId };
    }
    if (top) last.push({ ratio: strength(own, person) / top.kg, against: top.against });
  }
  if (last.length === 0) return null;
  const factor = Math.min(LIMITS[1], Math.max(LIMITS[0], median(last.map((f) => f.ratio))));
  return { factor, weeks: last.length, against: last[0].against };
}

const TYPICAL: Ease = { factor: 1, trusted: false, how: 'tipica', weeks: 0, against: null };

function group(sets: RankSet[]): Sets {
  const out: Sets = new Map();
  for (const s of sets) {
    const of = out.get(s.variantId);
    if (of) of.push(s);
    else out.set(s.variantId, [s]);
  }
  return out;
}

/**
 * La medida de cada máquina. Primero contra peso libre: el mismo movimiento o, si no hay, otro del mismo músculo.
 * La que no se pueda, contra otra máquina del mismo ejercicio ya medida o contra la de fábrica. `sets` sin descargas.
 */
export function machineEases(variants: EaseVariant[], sets: RankSet[], person: Person): Record<string, Ease> {
  const bySets = group(sets);
  const free = variants.filter((v) => isFree(v.lift) && bySets.has(v.id));
  const machines = variants.filter((v) => !isFree(v.lift));
  const out: Record<string, Ease> = {};
  for (const v of machines) {
    if (v.manual !== null) {
      out[v.id] = { ...TYPICAL, factor: v.manual, trusted: isRankedMachine(v.lift), how: 'mano' };
      continue;
    }
    if (!isRankedMachine(v.lift)) continue;
    const close = free.filter((f) => sameMove(f.lift, v.lift));
    const same = measure(v, close, bySets, person);
    if (same) out[v.id] = { ...same, trusted: true, how: 'libre' };
    else {
      const muscle = free.filter((f) => f.muscle === v.muscle);
      const near = measure(v, muscle, bySets, person);
      if (near) out[v.id] = { ...near, trusted: true, how: 'parecido' };
    }
  }
  const known = { ...out };
  for (const v of machines) {
    if (out[v.id]) continue;
    const others = machines.filter((o) => o.id !== v.id && o.exerciseId === v.exerciseId && o.lift === v.lift);
    const trusted = others.filter((o) => known[o.id]);
    // Sin ninguna medida, la de fábrica es el punto de partida y las demás se comparan con ella.
    const base = trusted.length ? trusted : others.filter((o) => o.id === o.lift);
    const m = base.length ? measure(v, base, bySets, person) : null;
    out[v.id] = m
      ? {
          ...m,
          factor: m.factor * (known[m.against]?.factor ?? 1),
          trusted: known[m.against]?.trusted ?? false,
          how: 'hermana',
        }
      : TYPICAL;
  }
  return out;
}

/** El ejercicio con peso libre con que conviene medir una máquina: el mismo, uno que se le parezca o el del músculo. */
export function referenceFor(v: EaseVariant, variants: EaseVariant[]): EaseVariant | null {
  if (!isRankedMachine(v.lift)) return null;
  const score = (f: EaseVariant) =>
    (sameMove(f.lift, v.lift) ? 8 : 0) +
    (family(f.lift) === family(v.lift) ? 4 : 0) +
    (RANK_LIFTS[f.lift].source === 'real' ? 2 : 0) +
    (f.lift.endsWith('.barra') ? 1 : 0);
  const options = variants.filter(
    (f) => f.id === f.lift && isFree(f.lift) && (f.muscle === v.muscle || sameMove(f.lift, v.lift)),
  );
  return options.reduce<EaseVariant | null>((top, f) => (!top || score(f) > score(top) ? f : top), null);
}

export type Known = { variants: EaseVariant[]; sets: RankSet[]; eases: Record<string, Ease>; person: Person };

/**
 * La carga de `to` que cuesta lo mismo que `set`, con sus mismas repeticiones, o null si no se puede comparar. En
 * dominadas y fondos es lo que se mueve en total, contando el cuerpo.
 */
export function sameEffort(set: RankSet, to: EaseVariant, known: Known): number | null {
  const from = known.variants.find((v) => v.id === set.variantId);
  if (!from) return null;
  const f = (v: EaseVariant) => known.eases[v.id]?.factor ?? 1;
  const perRep = strength({ ...set, lift: from.lift }, known.person) / totalKg(set, from, known.person);
  if (from.lift in RANK_LIFTS && to.lift in RANK_LIFTS) {
    const steps = rankSteps(from.lift, known.person, set.date, f(from));
    const other = rankSteps(to.lift, known.person, set.date, f(to));
    if (!steps || !other) return null;
    return kgAt(placeOf(strength({ ...set, lift: from.lift }, known.person), steps), other) / perRep;
  }
  if (from.exerciseId !== to.exerciseId) return null;
  const m =
    measure(to, [from], group(known.sets), known.person) ??
    inverse(measure(from, [to], group(known.sets), known.person));
  return m && totalKg(set, from, known.person) * m.factor;
}

const inverse = (m: Measure | null) => m && { ...m, factor: 1 / m.factor };

const totalKg = (set: RankSet, v: EaseVariant, person: Person) => strength({ ...set, lift: v.lift, reps: 1 }, person);

/** La mejor serie de la última vez que se usó, o null. */
export function lastBest(variantId: string, sets: RankSet[], person: Person): RankSet | null {
  const own = sets.filter((s) => s.variantId === variantId && strength(s, person) > 0);
  const last = own.reduce((d, s) => (s.date > d ? s.date : d), '');
  return own
    .filter((s) => s.date === last)
    .reduce<RankSet | null>((a, b) => (a && strength(a, person) >= strength(b, person) ? a : b), null);
}

/** La medida que hace que esa serie de `v` cueste lo mismo que `kg` en `to` con sus repeticiones: para corregirla a mano. */
export function factorFor(set: RankSet, v: EaseVariant, to: EaseVariant, kg: number, known: Known): number | null {
  const own = strength({ ...set, lift: v.lift }, known.person);
  const there = rankSteps(to.lift, known.person, set.date, known.eases[to.id]?.factor ?? 1);
  const here = rankSteps(v.lift, known.person, set.date);
  if (!there || !here || kg <= 0 || own <= 0) return null;
  const perRep = own / totalKg(set, v, known.person);
  return own / kgAt(placeOf(kg * perRep, there), here);
}

/** Como `factorFor`, pero la serie es de `from` y `kg` es lo que costaría lo mismo en `v`. */
export function factorInto(set: RankSet, from: EaseVariant, v: EaseVariant, kg: number, known: Known): number | null {
  const own = strength({ ...set, lift: from.lift }, known.person);
  const there = rankSteps(from.lift, known.person, set.date, known.eases[from.id]?.factor ?? 1);
  const here = rankSteps(v.lift, known.person, set.date);
  if (!there || !here || kg <= 0 || own <= 0) return null;
  const perRep = own / totalKg(set, from, known.person);
  return (kg * perRep) / kgAt(placeOf(own, there), here);
}

/** La otra máquina igual del mismo ejercicio con que conviene compararla: la ya comparada, la de fábrica o la usada. */
export function twinOf(v: EaseVariant, known: Known): EaseVariant | null {
  const score = (o: EaseVariant) =>
    (known.eases[v.id]?.against === o.id || known.eases[o.id]?.against === v.id ? 8 : 0) +
    (o.manual !== null ? 4 : 0) +
    (o.id === o.lift ? 2 : 0) +
    (known.sets.some((s) => s.variantId === o.id) ? 1 : 0);
  return known.variants
    .filter((o) => o.id !== v.id && o.exerciseId === v.exerciseId && o.lift === v.lift && !o.archived)
    .reduce<EaseVariant | null>((top, o) => (!top || score(o) > score(top) ? o : top), null);
}

/**
 * Entre dos máquinas sin peso libre, ¿ya se sabe cuánto cuesta una frente a la otra? Las dos sin medir valen lo mismo
 * para la cuenta, pero eso no quiere decir que cuesten igual.
 */
export const twinsKnown = (v: EaseVariant, o: EaseVariant, known: Known): boolean =>
  known.eases[v.id]?.against === o.id || known.eases[o.id]?.against === v.id || v.manual !== null || o.manual !== null;

export type Hint =
  /** Se midió: esta carga aquí es como aquella allá. */
  | { kind: 'igual'; set: RankSet; other: EaseVariant; kg: number }
  /** Lo último fue en otra variante: con eso, aquí tocaría esta carga. */
  | { kind: 'empezar'; set: RankSet; other: EaseVariant; kg: number; rough: boolean }
  | { kind: 'nueva' };

/** Lo que conviene saber al elegir una variante para entrenar, o null si no hay nada que decir. */
export function hintFor(v: EaseVariant, known: Known): Hint | null {
  const own = lastBest(v.id, known.sets, known.person);
  const how = (x: EaseVariant) => (known.eases[x.id]?.how ?? 'libre') as EaseHow;
  const rest = known.variants
    .filter((o) => o.exerciseId === v.exerciseId && o.id !== v.id && !movesBody(o.lift))
    .flatMap((other) => {
      const set = lastBest(other.id, known.sets, known.person);
      return set ? [{ other, set }] : [];
    })
    .sort((a, b) => b.set.date.localeCompare(a.set.date))[0];
  if (rest && !movesBody(v.lift) && (!own || rest.set.date > own.date)) {
    const { other, set } = rest;
    // De otra máquina igual que todavía no se ha medido no se sabe nada, aunque la primera sí esté medida.
    const linked =
      known.eases[v.id]?.against === other.id ||
      known.eases[other.id]?.against === v.id ||
      (v.lift === other.lift && !referenceFor(v, known.variants) && twinsKnown(v, other, known));
    const alike = v.lift === other.lift && how(v) === 'tipica' && !linked;
    const kg = alike && v.lift in RANK_LIFTS ? null : sameEffort(set, v, known);
    const rough = !linked && (how(v) === 'tipica' || how(other) === 'tipica');
    if (kg !== null) return { kind: 'empezar', set, other, kg, rough };
    return own || !known.eases[v.id] ? null : { kind: 'nueva' };
  }
  const twin = v.lift in RANK_LIFTS && !referenceFor(v, known.variants) ? twinOf(v, known) : null;
  const against = known.eases[v.id]?.against;
  const other = known.variants.find((o) => o.id === against) ?? (twin && twinsKnown(v, twin, known) ? twin : null);
  const kg = own && other ? sameEffort(own, other, known) : null;
  return own && other && kg !== null ? { kind: 'igual', set: own, other, kg } : null;
}
