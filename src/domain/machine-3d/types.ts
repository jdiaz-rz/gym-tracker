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
  'manijas',
  'altura',
  'agarre',
  'placas',
  'pasador',
  'barra',
  'ganchos',
  'topes',
  'banco',
  'escalon',
  'eje',
  'muslera',
  'camilla',
  'agarraderas',
  'hombreras',
] as const;
export type PartId = (typeof PARTS)[number];

/** Pieza que se puede señalar y el ajuste de la máquina que le corresponde, si tiene. */
export const PART_SETTING: Partial<Record<PartId, PresetSetting>> = {
  respaldo: 'Respaldo',
  asiento: 'Asiento',
  rodillo: 'Rodillo / almohadilla',
  altura: 'Altura de polea o soporte',
  ganchos: 'Altura de polea o soporte',
  banco: 'Respaldo',
};

type Shape =
  /** Bloque con bordes redondeados, centrado en `at` y girado `tilt` radianes en el plano x-y. */
  | { kind: 'block'; at: Vec3; size: Vec3; tilt?: number; round?: number }
  /** Tubo de un punto a otro: redondo, o cuadrado con `square`. `width` es el grosor total. */
  | { kind: 'tube'; from: Vec3; to: Vec3; width: number; square?: boolean }
  /** Disco de pesas con el eje hacia los lados. */
  | { kind: 'disc'; at: Vec3; radius: number; width: number };

export type Piece = Shape & { finish: Finish; part?: PartId };

/** Piezas que se mueven juntas: hasta dónde van, y cuánto giran (radianes, en el plano x-y) sobre un eje. */
export type Motion = { pieces: Piece[]; travel: Vec3; turn?: { pivot: Vec3; angle: number } };

/** Dónde queda un punto del grupo cuando el movimiento va en `k` (0 al empezar, 1 al final). */
export function moved({ travel, turn }: Motion, [x, y, z]: Vec3, k: number): Vec3 {
  const [px, py] = turn?.pivot ?? [0, 0];
  const [cos, sin] = [Math.cos((turn?.angle ?? 0) * k), Math.sin((turn?.angle ?? 0) * k)];
  return [
    px + (x - px) * cos - (y - py) * sin + travel[0] * k,
    py + (x - px) * sin + (y - py) * cos + travel[1] * k,
    z + travel[2] * k,
  ];
}

/** Punta de un cable: quieta, o amarrada al grupo `moves` de `moving` (se mueve con él). */
export type CableEnd = { at: Vec3; moves?: number };
export type Cable = { from: CableEnd; to: CableEnd };

/** Consejo de una parte que depende del ejercicio. */
export type PartTip =
  | 'polea-alta'
  | 'polea-media'
  | 'polea-baja'
  | 'asiento-pecho'
  | 'asiento-pecho-alto'
  | 'asiento-pecho-bajo'
  | 'asiento-hombros'
  | 'respaldo-rodilla'
  | 'respaldo-contigo'
  | 'plataforma-baja'
  | 'plataforma-quieta'
  | 'rodillo-muslos'
  | 'rodillo-empeine'
  | 'rodillo-talon'
  | 'barra-pecho'
  | 'barra-pecho-alto'
  | 'barra-cerrado'
  | 'barra-cara'
  | 'barra-cadera'
  | 'barra-trapecios'
  | 'banco-plano'
  | 'banco-inclinado'
  | 'banco-derecho'
  | 'banco-espalda'
  | 'banco-pie';

export type Machine3D = {
  /** Lo que no se mueve. */
  fixed: Piece[];
  /** Lo que se mueve; todos los grupos van y vuelven a la vez. */
  moving: Motion[];
  /** Se estiran solos entre sus dos puntas. */
  cables?: Cable[];
  parts: PartId[];
  /** Cómo suele ir una parte en este ejercicio; se suma a su explicación. */
  tips?: Partial<Record<PartId, PartTip>>;
  /** Punto al que mira la cámara y radio de lo que debe caber. */
  center: Vec3;
  radius: number;
};

/** La misma pieza a los dos lados. */
export const both = (make: (side: 1 | -1) => Piece): Piece[] => [make(1), make(-1)];
