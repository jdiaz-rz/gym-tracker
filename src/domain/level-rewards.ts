// Lo que se gana al subir de nivel: solo cómo se ven las cosas. Ninguna función de la app depende del nivel.
import { type Scene, TONES, type Texture, type Tone } from './image-scenes';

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
  | ({ level: number; kind: 'fondo' } & Scene)
  | { level: number; kind: 'figura'; tone: Tone }
  | { level: number; kind: 'insignia' };

/** Cada textura se gana primero en negro, después en gris y al final en blanco. */
export const REWARDS: readonly Reward[] = [
  { level: 3, kind: 'fondo', texture: 'discos', tone: 'negro' },
  { level: 5, kind: 'cuerpo', tint: 'azul' },
  { level: 6, kind: 'fondo', texture: 'discos', tone: 'gris' },
  { level: 7, kind: 'figura', tone: 'gris' },
  { level: 8, kind: 'fondo', texture: 'montanas', tone: 'negro' },
  { level: 10, kind: 'insignia' },
  { level: 11, kind: 'fondo', texture: 'discos', tone: 'blanco' },
  { level: 12, kind: 'figura', tone: 'blanco' },
  { level: 13, kind: 'cuerpo', tint: 'naranja' },
  { level: 14, kind: 'fondo', texture: 'montanas', tone: 'gris' },
  { level: 16, kind: 'fondo', texture: 'rayos', tone: 'negro' },
  { level: 18, kind: 'fondo', texture: 'montanas', tone: 'blanco' },
  { level: 19, kind: 'figura', tone: 'negro' },
  { level: 20, kind: 'insignia' },
  { level: 21, kind: 'fondo', texture: 'rayos', tone: 'gris' },
  { level: 23, kind: 'cuerpo', tint: 'violeta' },
  { level: 24, kind: 'fondo', texture: 'rayos', tone: 'blanco' },
  { level: 26, kind: 'fondo', texture: 'relieve', tone: 'negro' },
  { level: 28, kind: 'fondo', texture: 'relieve', tone: 'gris' },
  { level: 30, kind: 'insignia' },
  { level: 32, kind: 'fondo', texture: 'relieve', tone: 'blanco' },
  { level: 35, kind: 'cuerpo', tint: 'verde' },
  { level: 40, kind: 'insignia' },
  { level: LAST_FRAME, kind: 'insignia' },
];

/** Cuántas veces ha cambiado la insignia. Con cada cambio va también un título; en 0 todavía no hay. */
export const frameOf = (level: number) => Math.floor(Math.min(level, LAST_FRAME) / FRAME_EVERY);

export const rewardsBetween = (from: number, to: number) => REWARDS.filter((r) => r.level > from && r.level <= to);
export const nextReward = (level: number): Reward | null => REWARDS.find((r) => r.level > level) ?? null;

/** Desde qué nivel se puede usar una textura en ese tono; 0 si es de las de siempre. */
export const sceneLevel = (texture: Texture, tone: Tone): number =>
  REWARDS.find((r) => r.kind === 'fondo' && r.texture === texture && r.tone === tone)?.level ?? 0;

/** Al escoger una textura: el tono que ya se tenía si está ganado en ella, o el primero que lo esté. */
export const openTone = (texture: Texture, tone: Tone, level: number): Tone | null =>
  [tone, ...TONES].find((x) => sceneLevel(texture, x) <= level) ?? null;
