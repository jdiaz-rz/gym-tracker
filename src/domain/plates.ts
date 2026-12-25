// Discos por lado: con lo que pesa la barra y los discos que hay en el gimnasio, qué poner para llegar a una carga.
import type { Dict } from '@/i18n/es';

import type { Equipment, Variant } from './catalog';
import { type WeightUnit, fromKg, toKg } from './units';

export const BAR_KINDS = ['barra', 'barra_ez', 'smith'] as const satisfies Equipment[];
export type BarKind = (typeof BAR_KINDS)[number];

/** Discos que se pueden marcar, de mayor a menor. */
export const PLATES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};

export type PlateSetup = {
  /** Lo que pesa cada tipo de barra, en esa unidad; null = no se sabe y se pregunta. */
  bars: Record<WeightUnit, Record<BarKind, number | null>>;
  /** Los discos que hay. */
  plates: Record<WeightUnit, number[]>;
  /** Variantes con otra barra (en kg), o donde no se quieren ver los discos. */
  own: Record<string, number | 'oculto'>;
};

/** Solo la barra recta tiene un peso normal; la EZ y la Smith cambian mucho de un gimnasio a otro. */
export const DEFAULT_SETUP: PlateSetup = {
  bars: { kg: { barra: 20, barra_ez: null, smith: null }, lb: { barra: 45, barra_ez: null, smith: null } },
  plates: PLATES,
  own: {},
};

const isWeight = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** Lee lo guardado; lo que falte o no sirva queda como al principio. */
export function parseSetup(text: string | null): PlateSetup {
  let saved: Partial<PlateSetup> | null = null;
  try {
    saved = text ? (JSON.parse(text) as Partial<PlateSetup>) : null;
  } catch {
    // Se queda con lo normal.
  }
  const bars = (unit: WeightUnit) =>
    Object.fromEntries(
      BAR_KINDS.map((kind) => {
        const v = saved?.bars?.[unit]?.[kind];
        return [kind, isWeight(v) || v === null ? v : DEFAULT_SETUP.bars[unit][kind]];
      }),
    ) as Record<BarKind, number | null>;
  const plates = (unit: WeightUnit) => {
    const list = saved?.plates?.[unit];
    return Array.isArray(list) ? PLATES[unit].filter((p) => list.includes(p)) : PLATES[unit];
  };
  return {
    bars: { kg: bars('kg'), lb: bars('lb') },
    plates: { kg: plates('kg'), lb: plates('lb') },
    own: Object.fromEntries(Object.entries(saved?.own ?? {}).filter(([, v]) => isWeight(v) || v === 'oculto')),
  };
}

/**
 * Lo que pesa la barra de una variante, en su unidad. `preguntar` si no se sabe, `oculto` si no se quieren ver
 * los discos y null si no lleva barra con discos a los dos lados (la barra en esquina carga uno solo).
 */
export function barOf(
  setup: PlateSetup,
  v: Pick<Variant, 'id' | 'equipment' | 'unit'> & { like?: string },
): number | 'preguntar' | 'oculto' | null {
  const kind = BAR_KINDS.find((k) => k === v.equipment);
  if (!kind || (v.like ?? v.id).endsWith('.landmine')) return null;
  const own = setup.own[v.id];
  if (own === 'oculto') return own;
  if (own !== undefined) return Math.round(fromKg(own, v.unit) * 100) / 100;
  return setup.bars[v.unit][kind] ?? 'preguntar';
}

/** Cambia la barra de todas las de ese tipo (y esta deja de tener una propia). */
export function setKindBar(setup: PlateSetup, v: Pick<Variant, 'id' | 'equipment' | 'unit'>, bar: number): PlateSetup {
  const own = { ...setup.own };
  delete own[v.id];
  return { ...setup, own, bars: { ...setup.bars, [v.unit]: { ...setup.bars[v.unit], [v.equipment]: bar } } };
}

/** Cambia (u oculta) la barra solo en esa variante. */
export function setOwnBar(setup: PlateSetup, v: Pick<Variant, 'id' | 'unit'>, bar: number | 'oculto'): PlateSetup {
  return { ...setup, own: { ...setup.own, [v.id]: bar === 'oculto' ? bar : toKg(bar, v.unit) } };
}

export type Loading =
  | { kind: 'exacto'; /** De un lado, de mayor a menor. */ plates: number[] }
  | { kind: 'solo-barra' }
  | { kind: 'menos-que-barra' }
  | { kind: 'no-da'; /** Las cargas más cercanas que sí se pueden armar. */ near: number[] };

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Qué discos van a cada lado para `load`, con los menos posibles. Todo en la misma unidad. */
export function platesFor(load: number, bar: number, plates: number[]): Loading {
  // En centésimas, y contando cada disco por los dos lados, para no perder decimales.
  const target = Math.round((load - bar) * 100);
  if (target < 0) return { kind: 'menos-que-barra' };
  if (target === 0) return { kind: 'solo-barra' };
  const pairs = [...plates].sort((a, b) => b - a).map((p) => ({ plate: p, cost: Math.round(p * 200) }));
  if (pairs.length === 0) return { kind: 'no-da', near: [bar] };
  const step = pairs.reduce((g, p) => gcd(g, p.cost), 0);
  const last = Math.ceil((target + pairs[0].cost) / step);
  // fewest[i]: menos pares de discos para llegar a i pasos; Infinity si no se puede.
  const fewest = [0];
  for (let i = 1; i <= last; i++) {
    fewest[i] = Math.min(...pairs.map((p) => (i * step >= p.cost ? fewest[i - p.cost / step] + 1 : Infinity)));
  }
  const at = target / step;
  if (Number.isInteger(at) && fewest[at] < Infinity) {
    const side: number[] = [];
    for (let i = at; i > 0;) {
      const p = pairs.find((x) => i * step >= x.cost && fewest[i - x.cost / step] === fewest[i] - 1)!;
      side.push(p.plate);
      i -= p.cost / step;
    }
    return { kind: 'exacto', plates: side };
  }
  let below = Math.floor(at);
  while (fewest[below] === Infinity) below--;
  let above = Math.ceil(at);
  while (fewest[above] === Infinity) above++;
  return { kind: 'no-da', near: [below, above].map((i) => bar + (i * step) / 100) };
}

/** Número con hasta 2 decimales, con el decimal del idioma: los discos de 1,25 los necesitan. */
export const plateText = (n: number, t: Dict) => String(Math.round(n * 100) / 100).replace('.', t.common.decimal);

/** "2 × 20 + 5 por lado", o por qué no se puede. */
export function loadingText(l: Loading, bar: number, unit: WeightUnit, t: Dict): string {
  const k = t.plates;
  if (l.kind === 'solo-barra') return k.onlyBar;
  if (l.kind === 'menos-que-barra') return k.lessThanBar(`${plateText(bar, t)} ${unit}`);
  if (l.kind === 'no-da') return k.notExact(`${l.near.map((n) => plateText(n, t)).join(k.or)} ${unit}`);
  const groups = [...new Set(l.plates)].map((p) => {
    const n = l.plates.filter((x) => x === p).length;
    return n > 1 ? `${n} × ${plateText(p, t)}` : plateText(p, t);
  });
  return k.perSide(groups.join(' + '));
}

/** Discos de un lado en el dibujo de una meta: los que ya se levantan y los que faltan para llegar. */
export type GoalPlates = { now: number[]; missing: number[] };

/** Más de estos por lado no caben en el dibujo. */
const MAX_DRAWN = 7;

/** Lo que no se arme exacto se dibuja con lo más cercano por debajo; null si no hay cómo dibujarlo. */
export function goalPlates(current: number, target: number, bar: number, plates: number[]): GoalPlates | null {
  if (target <= bar) return null;
  const side = (load: number): number[] => {
    const l = platesFor(load, bar, plates);
    if (l.kind === 'exacto') return l.plates;
    return l.kind === 'no-da' && l.near[0] > bar ? side(l.near[0]) : [];
  };
  const now = side(Math.min(current, target));
  const missing = current >= target ? [] : side(bar + target - Math.max(current, bar));
  return now.length + missing.length === 0 || now.length + missing.length > MAX_DRAWN ? null : { now, missing };
}
