// Lo que se gana al subir de nivel: solo cómo se ven las cosas. Ninguna función de la app depende del nivel.
import type { GymBack } from './gym-image';

/** Degradados para los músculos de la imagen, de arriba abajo. En la app siguen en rojo, que es su color. */
export const BODY_TINTS = {
  azul: ['#8FD3FF', '#1E5BD6'],
  naranja: ['#FFD25A', '#E8481C'],
  violeta: ['#FF9AD5', '#6B3FD6'],
  verde: ['#C9F26B', '#12906A'],
} as const;
export type BodyTint = keyof typeof BODY_TINTS;
export const isTint = (v: unknown): v is BodyTint => typeof v === 'string' && Object.hasOwn(BODY_TINTS, v);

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
