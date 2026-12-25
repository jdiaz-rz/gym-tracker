// Cómo se describe una máquina en 3D: una lista de piezas sencillas (tubos, cojines, discos) y su movimiento.
// Medidas en metros: x hacia adelante, y hacia arriba, z hacia los lados. Sin nada de 3D aquí: solo datos.
import type { Pose } from '../figure-3d/rig';
import type { Zone } from '../figure-3d/skin';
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
  'pechera',
  'almohadillas',
  'apertura',
  'soporte',
  'rodillera',
  'cadera',
  'disco',
  'barraLibre',
  'mancuernas',
  'bancoLibre',
  'soportes',
  'discoLibre',
  'barraFija',
  'paralelas',
  'apoyoBrazos',
  'puntaFija',
] as const;
export type PartId = (typeof PARTS)[number];

/** Pieza que se puede señalar y el ajuste de la máquina que le corresponde, si tiene. */
export const PART_SETTING: Partial<Record<PartId, PresetSetting>> = {
  respaldo: 'Respaldo',
  asiento: 'Asiento',
  rodillo: 'Rodillo / almohadilla',
  almohadillas: 'Rodillo / almohadilla',
  altura: 'Altura de polea o soporte',
  ganchos: 'Altura de polea o soporte',
  soporte: 'Altura de polea o soporte',
  cadera: 'Altura de polea o soporte',
  banco: 'Respaldo',
  pechera: 'Respaldo',
};

type Shape =
  /** Bloque con bordes redondeados, centrado en `at` y girado `tilt` radianes en el plano x-y. */
  | { kind: 'block'; at: Vec3; size: Vec3; tilt?: number; round?: number }
  /** Tubo de un punto a otro: redondo, o cuadrado con `square`. `width` es el grosor total. */
  | { kind: 'tube'; from: Vec3; to: Vec3; width: number; square?: boolean }
  /** Disco de pesas con el eje hacia los lados. */
  | { kind: 'disc'; at: Vec3; radius: number; width: number };

export type Piece = Shape & { finish: Finish; part?: PartId };

/** Giro en radianes sobre un eje que pasa por `pivot`: hacia los lados (z, si no se dice), vertical (y) o hacia el
 * frente (x). */
export type Turn = { pivot: Vec3; angle: number; axis?: 'x' | 'y' | 'z' };

/** Piezas que se mueven juntas: hasta dónde van y cuánto giran. */
export type Motion = { pieces: Piece[]; travel: Vec3; turn?: Turn };

/** Dónde queda un punto del grupo cuando el movimiento va en `k` (0 al empezar, 1 al final). */
export function moved({ travel, turn }: Motion, [x, y, z]: Vec3, k: number): Vec3 {
  const [px, py, pz] = turn?.pivot ?? [0, 0, 0];
  const [cos, sin] = [Math.cos((turn?.angle ?? 0) * k), Math.sin((turn?.angle ?? 0) * k)];
  if (turn?.axis === 'x')
    return [
      x + travel[0] * k,
      py + (y - py) * cos - (z - pz) * sin + travel[1] * k,
      pz + (y - py) * sin + (z - pz) * cos + travel[2] * k,
    ];
  if (turn?.axis === 'y')
    return [
      px + (x - px) * cos + (z - pz) * sin + travel[0] * k,
      y + travel[1] * k,
      pz - (x - px) * sin + (z - pz) * cos + travel[2] * k,
    ];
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
  | 'manijas-empujar'
  | 'manijas-juntar'
  | 'manijas-abrir'
  | 'manijas-jalar'
  | 'pechera-remo'
  | 'manijas-bajar'
  | 'manijas-curl'
  | 'asiento-eje'
  | 'asiento-axilas'
  | 'rodillo-espalda'
  | 'rodillo-pecho'
  | 'eje-rodilla'
  | 'eje-cadera'
  | 'eje-cintura'
  | 'eje-hombro'
  | 'eje-codo'
  | 'manijas-pecho'
  | 'manijas-hundir'
  | 'manijas-estirar'
  | 'manijas-encoger'
  | 'manijas-dominada'
  | 'manijas-fondos'
  | 'asiento-codos'
  | 'almohadillas-brazos'
  | 'rodillo-cadera'
  | 'rodillo-tobillos'
  | 'rodillo-rodillas'
  | 'respaldo-borde'
  | 'respaldo-atras'
  | 'plataforma-fija'
  | 'placas-ayuda'
  | 'almohadillas-fuera'
  | 'almohadillas-dentro'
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
  | 'banco-pie'
  | 'mancuernas-par'
  | 'mancuerna-dos-manos'
  | 'mancuerna-un-lado';

/**
 * Lo que la persona lleva, dibujado a lo largo de z: en una mano (sigue su agarre) o entre las dos. Entre las dos queda
 * derecho, salvo que siga los antebrazos o apunte a un punto fijo (`to`) o a una dirección (`along`).
 */
export type Held = {
  pieces: Piece[];
  by: 'both' | 'left' | 'right';
  aim?: 'forearms' | { to: Vec3 } | { along: Vec3 };
};

/** Quien hace el ejercicio. En una máquina `held` va vacío: lo que agarra es de ella. */
export type Person = {
  /** Cómo está cuando el movimiento va en `k` (0 al empezar, 1 al final). */
  pose: (k: number) => Pose;
  held: Held[];
  /** Con las manos abiertas. */
  openHands?: boolean;
  /** Partes del cuerpo que se pueden señalar y su consejo de postura. */
  cues: Partial<Record<Zone, Cue>>;
};

export type Cue =
  | 'codos-45'
  | 'omoplatos'
  | 'pies-firmes'
  | 'codos-quietos'
  | 'sin-balanceo'
  | 'palmas-arriba'
  | 'rodillas-punta'
  | 'espalda-derecha'
  | 'talones'
  | 'codos-cerca'
  | 'codos-doblados'
  | 'codos-juntos'
  | 'codos-remo'
  | 'codos-colgados'
  | 'codos-apoyados'
  | 'codos-debajo'
  | 'codos-dominada'
  | 'codos-goblet'
  | 'codos-flexion'
  | 'codos-estirados'
  | 'codos-90'
  | 'codos-costilla'
  | 'torso-fondos'
  | 'cuerpo-derecho'
  | 'espalda-banco'
  | 'espalda-plana'
  | 'cadera-atras'
  | 'cadera-sube'
  | 'rodillas-suaves'
  | 'rodilla-atras'
  | 'rodillas-afuera'
  | 'rodillas-90'
  | 'rodilla-adelante'
  | 'pies-zancada'
  | 'pie-atras'
  | 'pies-anchos'
  | 'hombros-orejas'
  | 'hombros-abajo'
  | 'hombros-lados'
  | 'hombros-frente'
  | 'manos-hombros'
  | 'manos-martillo'
  | 'manos-abdomen'
  | 'manos-cabeza'
  | 'manos-dominada'
  | 'espalda-despega'
  | 'piernas-suben'
  | 'mirada'
  | 'codos-costilla-abajo'
  | 'pecho-arriba'
  | 'rodilla-eje'
  | 'espalda-respaldo'
  | 'manos-agarraderas';

export type Machine3D = {
  /** Lo que no se mueve. */
  fixed: Piece[];
  /** Lo que se mueve; todos los grupos van y vuelven a la vez. */
  moving: Motion[];
  /** Se estiran solos entre sus dos puntas. */
  cables?: Cable[];
  person?: Person;
  /** Desde dónde se ve al abrir, en radianes, cuando lo que trabaja queda por detrás. */
  yaw?: number;
  parts: PartId[];
  /** Cómo suele ir una parte en este ejercicio; se suma a su explicación. */
  tips?: Partial<Record<PartId, PartTip>>;
  /** Punto al que mira la cámara y radio de lo que debe caber. */
  center: Vec3;
  radius: number;
};

/** La misma pieza a los dos lados. */
export const both = (make: (side: 1 | -1) => Piece): Piece[] => [make(1), make(-1)];
