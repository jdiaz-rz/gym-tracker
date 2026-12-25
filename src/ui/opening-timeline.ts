// Los tiempos de la animación al abrir, en % de 5 s como en el tablero «Al abrir»: los 2,5 s del dibujo acaban en 50.
import { Easing } from 'react-native-reanimated';

import type { Shard } from '@/ui/opening-shards';

export const SCENE = { width: 390, height: 844 } as const;
/** Cuando el logo pega en el vidrio. */
export const HIT = 22.4;
export const STILL = 50;
/** Lo que tarda en irse para mostrar la app. */
export const END = 54;
export const MS_PER_UNIT = 50;

const linear = (x: number) => {
  'worklet';
  return x;
};
const EASES = {
  linear,
  out: Easing.bezierFn(0.12, 0.8, 0.3, 1),
  soft: Easing.bezierFn(0.42, 0, 0.58, 1),
  hit: Easing.bezierFn(0.6, 0, 0.95, 0.5),
  fly: Easing.bezierFn(0.2, 0.65, 0.55, 1),
  fall: Easing.bezierFn(0.45, 0, 0.9, 0.65),
};
type Ease = keyof typeof EASES;

/** En qué momento, qué valor y cómo va desde ahí hasta el siguiente. */
type Key = readonly [at: number, value: number, ease?: Ease];
export type Track = readonly Key[];

/** El valor de una pista en un momento. */
export function valueAt(track: Track, at: number): number {
  'worklet';
  if (at <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    const [from, a, ease] = track[i - 1];
    const [to, b] = track[i];
    if (at < to) return a + (b - a) * EASES[ease ?? 'linear']((at - from) / (to - from));
  }
  return track[track.length - 1][1];
}

export const LOGO_TRACKS = {
  opacity: [
    [0, 0, 'out'],
    [9, 1],
  ],
  y: [
    [12, 362, 'soft'],
    [18.4, 388, 'hit'],
    [22.4, 268],
    [24, 270, 'out'],
    [31, -30, 'soft'],
    [41, 0],
  ],
  scaleX: [
    [0, 0.7, 'out'],
    [9, 1],
    [12, 1, 'soft'],
    [18.4, 1.08, 'hit'],
    [22.4, 0.93],
    [24, 1.05, 'out'],
    [31, 0.97, 'soft'],
    [41, 1],
  ],
  scaleY: [
    [0, 0.7, 'out'],
    [9, 1],
    [12, 1, 'soft'],
    [18.4, 0.88, 'hit'],
    [22.4, 1.09],
    [24, 0.94, 'out'],
    [31, 1.05, 'soft'],
    [41, 1],
  ],
} satisfies Record<string, Track>;

/** Cuánto se atrasan los niveles de atrás, en unidades del logo (100 de lado). */
export const LEVEL_TRACKS: readonly Track[] = [
  [[0, 0]],
  [
    [18.4, 0],
    [22.4, 7],
    [24, 0],
    [28, 10],
    [39, 0],
  ],
  [
    [0, 0],
    [18.4, -3],
    [22.4, 16],
    [24, -2],
    [28, 24],
    [40, 0],
  ],
];

export const TRAIL_TRACKS = {
  opacity: [
    [19.8, 0],
    [22, 0.8],
    [24, 0.5],
    [27.6, 0.9],
    [35, 0],
  ],
  scale: [
    [19.8, 0.2],
    [22, 0.8],
    [24, 0.5],
    [27.6, 1],
    [35, 0.5],
  ],
} satisfies Record<string, Track>;

export const GLASS_IN: Track = [
  [2, 0],
  [10, 1],
];
/** Cuando se parte: el vidrio entero deja su lugar a los pedazos. */
export const BREAK = 24;

export const FLASH_TRACKS = {
  opacity: [
    [22.2, 0, 'out'],
    [22.8, 0.95, 'out'],
    [31, 0],
  ],
  scale: [
    [22.2, 0.1, 'out'],
    [22.8, 0.45, 'out'],
    [31, 1.5],
  ],
} satisfies Record<string, Track>;

export const SHAKE_TRACKS = {
  x: [
    [22.4, 0],
    [23.2, -3],
    [24.4, 4],
    [25.6, -3],
    [27.2, 2],
    [28.8, 0],
  ],
  y: [
    [22.4, 0],
    [23.2, -6],
    [24.4, 3],
    [25.6, 2],
    [27.2, -1],
    [28.8, 0],
  ],
} satisfies Record<string, Track>;

/** El nombre y la frase suben mientras aparecen: 0 a 1. */
export const NAME_IN: Track = [
  [28.4, 0, 'out'],
  [39, 1],
];
export const PHRASE_IN: Track = [
  [39, 0, 'out'],
  [49, 1],
];
export const LEAVE: Track = [
  [STILL, 1],
  [END, 0],
];

/** Dónde va un pedazo: quieto, vuela y cae mientras se borra. */
export function flightAt(flight: Shard[3], at: number) {
  'worklet';
  const [start, top, x1, y1, r1, end, x2, y2, r2] = flight;
  if (at < BREAK || at >= end) return { opacity: 0, x: 0, y: 0, rotate: 0, scale: 1 };
  if (at <= start) return { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 };
  if (at <= top) {
    const p = EASES.fly((at - start) / (top - start));
    return { opacity: 1, x: x1 * p, y: y1 * p, rotate: r1 * p, scale: 1 };
  }
  const p = EASES.fall((at - top) / (end - top));
  return {
    opacity: 1 - p,
    x: x1 + (x2 - x1) * p,
    y: y1 + (y2 - y1) * p,
    rotate: r1 + (r2 - r1) * p,
    scale: 1 - 0.2 * p,
  };
}

/** El rectángulo que ocupa un contorno hecho de rectas, con aire para el borde. */
export function boxOf(d: string) {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs) - 1;
  const y = Math.min(...ys) - 1;
  return { x, y, width: Math.max(...xs) + 1 - x, height: Math.max(...ys) + 1 - y };
}
