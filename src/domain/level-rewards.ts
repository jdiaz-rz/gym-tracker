// Lo que se gana al subir de nivel: solo cómo se ven las cosas. Ninguna función de la app depende del nivel.
import type { GymBack } from './gym-image';

/** Los colores con que se pueden pintar los músculos, además del rojo de siempre. */
export const BODY_TINTS = {
  azul: '#2F6BD0',
  naranja: '#D9661F',
  violeta: '#7E45C9',
  verde: '#5F8A2C',
} as const;
export type BodyTint = keyof typeof BODY_TINTS;
export const isTint = (v: string | null | undefined): v is BodyTint => !!v && Object.hasOwn(BODY_TINTS, v);

/** Cada cuántos niveles cambia la forma de la insignia, y hasta cuál. */
export const FRAME_EVERY = 10;
const LAST_FRAME = 50;

export type Reward =
  | { level: number; kind: 'cuerpo'; tint: BodyTint }
  | { level: number; kind: 'fondo'; back: GymBack }
  | { level: number; kind: 'insignia' };

export const REWARDS: readonly Reward[] = [
  { level: 3, kind: 'fondo', back: 'grafito' },
  { level: 5, kind: 'cuerpo', tint: 'azul' },
  { level: 8, kind: 'fondo', back: 'azul' },
  { level: 10, kind: 'insignia' },
  { level: 13, kind: 'cuerpo', tint: 'naranja' },
  { level: 16, kind: 'fondo', back: 'morado' },
  { level: 20, kind: 'insignia' },
  { level: 23, kind: 'cuerpo', tint: 'violeta' },
  { level: 26, kind: 'fondo', back: 'verde' },
  { level: 30, kind: 'insignia' },
  { level: 35, kind: 'cuerpo', tint: 'verde' },
  { level: 40, kind: 'insignia' },
  { level: LAST_FRAME, kind: 'insignia' },
];

/** Cuántas veces ha cambiado la insignia. */
export const frameOf = (level: number) => Math.floor(Math.min(level, LAST_FRAME) / FRAME_EVERY);

export const rewardsBetween = (from: number, to: number) => REWARDS.filter((r) => r.level > from && r.level <= to);
export const nextReward = (level: number): Reward | null => REWARDS.find((r) => r.level > level) ?? null;

/** Desde qué nivel se puede usar un fondo; null si es de los de siempre. */
export const backLevel = (back: GymBack): number | null =>
  REWARDS.find((r) => r.kind === 'fondo' && r.back === back)?.level ?? null;
