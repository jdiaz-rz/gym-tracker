// Cómo se describe una máquina en 3D: una lista de piezas sencillas (tubos, cojines, discos) y su movimiento.
// Medidas en metros: x hacia adelante, y hacia arriba, z hacia los lados. Sin nada de 3D aquí: solo datos.
import type { PresetSetting } from '../machine';

export type Vec3 = readonly [number, number, number];

export type Finish = 'frame' | 'steel' | 'pad' | 'plate' | 'rubber' | 'accent';

export const PARTS = [
  'respaldo',
  'asiento',
  'plataforma',
  'discos',
  'seguros',
  'rodillo',
  'apoyapies',
  'altura',
  'agarre',
  'placas',
  'pasador',
] as const;
export type PartId = (typeof PARTS)[number];

/** Pieza que se puede señalar y el ajuste de la máquina que le corresponde, si tiene. */
export const PART_SETTING: Partial<Record<PartId, PresetSetting>> = {
  respaldo: 'Respaldo',
  asiento: 'Asiento',
  rodillo: 'Rodillo / almohadilla',
  altura: 'Altura de polea o soporte',
};

type Shape =
  /** Bloque con bordes redondeados, centrado en `at` y girado `tilt` radianes en el plano x-y. */
  | { kind: 'block'; at: Vec3; size: Vec3; tilt?: number; round?: number }
  /** Tubo de un punto a otro: redondo, o cuadrado con `square`. `width` es el grosor total. */
  | { kind: 'tube'; from: Vec3; to: Vec3; width: number; square?: boolean }
  /** Disco de pesas con el eje hacia los lados. */
  | { kind: 'disc'; at: Vec3; radius: number; width: number };

export type Piece = Shape & { finish: Finish; part?: PartId };

/** Piezas que se mueven juntas y hasta dónde van desde su posición inicial. */
export type Motion = { pieces: Piece[]; travel: Vec3 };

/** Punta de un cable: quieta, o amarrada al grupo `moves` de `moving` (se mueve con él). */
export type CableEnd = { at: Vec3; moves?: number };
export type Cable = { from: CableEnd; to: CableEnd };

export type PulleyHeight = 'alta' | 'media' | 'baja';

export type Machine3D = {
  /** Lo que no se mueve. */
  fixed: Piece[];
  /** Lo que se mueve; todos los grupos van y vuelven a la vez. */
  moving: Motion[];
  /** Se estiran solos entre sus dos puntas. */
  cables?: Cable[];
  parts: PartId[];
  /** Dónde suele ir la polea en este ejercicio. */
  pulley?: PulleyHeight;
  /** Punto al que mira la cámara y radio de lo que debe caber. */
  center: Vec3;
  radius: number;
};

/** La misma pieza a los dos lados. */
export const both = (make: (side: 1 | -1) => Piece): Piece[] => [make(1), make(-1)];
