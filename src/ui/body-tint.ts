// El color con que se encienden los músculos: el rojo de siempre o uno ganado al subir de nivel. Los rangos no cambian,
// porque ahí el color dice cuál es. Se lee al abrir la app y queda en memoria para todas las pantallas.
import { useSyncExternalStore } from 'react';

import { tonesOf } from '@/domain/gym-image';
import { BODY_TINTS, type BodyTint } from '@/domain/level-rewards';
import type { WorkLevel } from '@/domain/muscle-work';
import { LIT, SOFT } from '@/ui/body-tones';
import type { Tones } from '@/ui/rank-colors';

type Both<T> = Record<'dark' | 'light', T>;
export type TintTones = {
  lit: Tones;
  /** El que ayuda en un ejercicio. */
  soft: Both<Tones>;
  /** «Esta semana», según las series; null con el rojo, que ya tiene los suyos. */
  work: Both<Record<Exclude<WorkLevel, 0>, Tones>> | null;
};

const mix = (hex: string, to: number, part: number) =>
  tonesOf(
    `#${[1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16))
      .map((v) =>
        Math.round(v + (to - v) * part)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`.toUpperCase(),
  );

export function tintTones(tint: BodyTint | null): TintTones {
  if (!tint) return { lit: LIT, soft: SOFT, work: null };
  const hex = BODY_TINTS[tint];
  return {
    lit: tonesOf(hex),
    soft: { dark: mix(hex, 26, 0.6), light: mix(hex, 255, 0.5) },
    work: {
      dark: { 1: mix(hex, 10, 0.55), 2: mix(hex, 10, 0.25), 3: mix(hex, 255, 0.15) },
      light: { 1: mix(hex, 255, 0.55), 2: mix(hex, 255, 0.15), 3: mix(hex, 0, 0.45) },
    },
  };
}

let current: { tint: BodyTint | null; tones: TintTones } = { tint: null, tones: tintTones(null) };
const listeners = new Set<() => void>();

export function setTint(tint: BodyTint | null): void {
  if (tint === current.tint) return;
  current = { tint, tones: tintTones(tint) };
  for (const l of listeners) l();
}

const read = () => current;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Fuera de una pantalla. */
export const tintNow = read;
export const useTint = () => useSyncExternalStore(subscribe, read, read);
