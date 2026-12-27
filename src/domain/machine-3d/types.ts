// Cómo se describe una máquina en 3D: una lista de piezas sencillas (tubos, cojines, discos) y su movimiento.
// Medidas en metros: x hacia adelante, y hacia arriba, z hacia los lados. Sin nada de 3D aquí: solo datos.
import { type Quat, add, sub, turned } from '../figure-3d/space';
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
  'pared',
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

/** Piezas que se mueven juntas: hasta dónde van y cuánto giran. `path`: cuánto se han corrido en `k`, si no van derecho. */
export type Motion = { pieces: Piece[]; travel: Vec3; path?: (k: number) => Vec3; turn?: Turn; spin?: Spin };

/** Giro que no va parejo alrededor de un solo eje. */
export type Spin = { pivot: Vec3; to: (k: number) => Quat };

/** Dónde queda un punto del grupo cuando el movimiento va en `k` (0 al empezar, 1 al final). */
export function moved({ travel, path, turn, spin }: Motion, point: Vec3, k: number): Vec3 {
  const [x, y, z] = point;
  const [dx, dy, dz] = path ? path(k) : [travel[0] * k, travel[1] * k, travel[2] * k];
  if (spin) return add(add(spin.pivot, turned(spin.to(k), sub(point, spin.pivot))), [dx, dy, dz]);
  const [px, py, pz] = turn?.pivot ?? [0, 0, 0];
  const [cos, sin] = [Math.cos((turn?.angle ?? 0) * k), Math.sin((turn?.angle ?? 0) * k)];
  if (turn?.axis === 'x')
    return [x + dx, py + (y - py) * cos - (z - pz) * sin + dy, pz + (y - py) * sin + (z - pz) * cos + dz];
  if (turn?.axis === 'y')
    return [px + (x - px) * cos + (z - pz) * sin + dx, y + dy, pz - (x - px) * sin + (z - pz) * cos + dz];
  return [px + (x - px) * cos - (y - py) * sin + dx, py + (x - px) * sin + (y - py) * cos + dy, z + dz];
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
  /** Cuánto se voltea toda la persona, en radianes, si no mira hacia -x. */
  turn?: number;
  /** Cuánto se tumba hacia su izquierda, en radianes, antes de voltearse. */
  tip?: number;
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
  | 'manos-empuje'
  | 'manos-frente'
  | 'manos-cerrado'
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
  | 'manos-agarraderas'
  | 'pecho-apoyado'
  | 'codos-atras'
  | 'codos-almohadilla'
  | 'espalda-pegada'
  | 'pies-completos'
  | 'rodillas-sin-trabar'
  | 'rodillas-almohadilla'
  | 'talon-abajo'
  | 'rodillas-casi-rectas'
  | 'rodillas-rodillo'
  | 'espalda-borde'
  | 'espalda-linea'
  | 'cadera-borde'
  | 'manos-disco'
  | 'rodillas-fuera-camilla'
  | 'cadera-camilla'
  | 'espalda-rodillo'
  | 'espalda-enrolla'
  | 'manos-cruzadas'
  | 'manos-quietas'
  | 'cadera-quieta'
  | 'codos-altos'
  | 'manos-cara'
  | 'torso-gira'
  | 'codos-plancha'
  | 'cadera-alta'
  | 'espalda-piso'
  | 'manos-atras'
  | 'pies-juntos'
  | 'manos-colgado'
  | 'rodillas-pared'
  | 'espalda-pared'
  | 'manos-sueltas'
  | 'espalda-caminar'
  | 'pies-pasos';

export type Machine3D = {
  /** Lo que no se mueve. */
  fixed: Piece[];
  /** Lo que se mueve; todos los grupos van y vuelven a la vez. */
  moving: Motion[];
  /** Se estiran solos entre sus dos puntas. */
  cables?: Cable[];
  person?: Person;
  /** Se sostiene una posición: no hay movimiento que ver. */
  still?: boolean;
  /** No va y vuelve: da vueltas de 0 a 1, una cada tantos segundos. */
  loop?: number;
  /** Desde dónde se ve al abrir, en radianes, cuando lo que trabaja queda por detrás. */
  yaw?: number;
  parts: PartId[];
  /** Cómo suele ir una parte en este ejercicio; se suma a su explicación. */
  tips?: Partial<Record<PartId, PartTip>>;
  /** Punto al que mira la cámara y radio de lo que debe caber. */
  center: Vec3;
  radius: number;
};

/** Dónde queda en la escena un punto de la persona, después de tumbarla y voltearla. */
export function placedIn({ turn = 0, tip = 0 }: Pick<Person, 'turn' | 'tip'>, [x, y, z]: Vec3): Vec3 {
  const high = y * Math.cos(tip) - z * Math.sin(tip);
  const side = y * Math.sin(tip) + z * Math.cos(tip);
  return [x * Math.cos(turn) + side * Math.sin(turn), high, side * Math.cos(turn) - x * Math.sin(turn)];
}

/** La misma pieza a los dos lados. */
export const both = (make: (side: 1 | -1) => Piece): Piece[] => [make(1), make(-1)];
