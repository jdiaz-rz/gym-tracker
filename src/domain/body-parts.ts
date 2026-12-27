// Partes del cuerpo que pueden molestar y qué ejercicios las cargan. Las articulaciones de los ejercicios de
// fábrica están escritas a mano; las de los propios se estiman por sus músculos. Es una guía, no un diagnóstico:
// la persona puede corregirla en cada molestia.
import type { Muscle } from './anatomy';
import type { Exercise } from './catalog';

export const JOINTS = [
  'cuello',
  'hombro',
  'codo',
  'muneca',
  'espalda_alta',
  'espalda_baja',
  'cadera',
  'rodilla',
  'tobillo',
] as const;
export type Joint = (typeof JOINTS)[number];

/** Músculos que se ofrecen; los de hombro, trapecio, espalda media y lumbar ya están cubiertos arriba. */
export const PART_MUSCLES = [
  'pecho',
  'dorsal',
  'biceps',
  'triceps',
  'antebrazo',
  'abdomen',
  'oblicuos',
  'gluteo',
  'cuadriceps',
  'isquios',
  'aductores',
  'abductores',
  'pantorrilla',
] as const satisfies readonly Muscle[];

export type BodyPart = Joint | (typeof PART_MUSCLES)[number];
export const BODY_PARTS: readonly BodyPart[] = [...JOINTS, ...PART_MUSCLES];

export const SIDES = ['izquierda', 'derecha', 'ambas'] as const;
export type Side = (typeof SIDES)[number];

/** Partes del centro del cuerpo: no se pregunta el lado. */
const CENTRAL: readonly BodyPart[] = ['cuello', 'espalda_alta', 'espalda_baja', 'abdomen'];
export const hasSide = (part: BodyPart) => !CENTRAL.includes(part);

export function parsePart(value: string): BodyPart | null {
  return BODY_PARTS.find((p) => p === value) ?? null;
}

const PRESS: Joint[] = ['hombro', 'codo', 'muneca'];
const PULL: Joint[] = ['hombro', 'codo'];
const ROW: Joint[] = ['hombro', 'codo', 'espalda_alta'];
const CURL: Joint[] = ['codo', 'muneca'];

/** Articulaciones que carga cada ejercicio de fábrica (una prueba exige que estén todos). */
export const FACTORY_JOINTS: Record<string, Joint[]> = {
  'press-banca': PRESS,
  'press-banca-cerrado': PRESS,
  'press-pecho-sentado': PRESS,
  'press-inclinado': PRESS,
  'press-declinado': PRESS,
  'peck-deck': ['hombro'],
  aperturas: ['hombro', 'codo'],
  'cruce-polea': ['hombro'],
  'cruce-polea-bajo': ['hombro'],
  flexiones: PRESS,
  'remo-t': [...ROW, 'espalda_baja'],
  'jalon-pecho': PULL,
  'jalon-pecho-neutro': PULL,
  'remo-sentado-polea': [...ROW, 'espalda_baja'],
  'remo-sentado-polea-ancho': [...ROW, 'espalda_baja'],
  'pull-over': ['hombro'],
  'pullover-mancuerna': ['hombro'],
  'pullover-maquina': ['hombro'],
  'extension-lumbar': ['espalda_baja', 'cadera'],
  dominadas: PULL,
  'remo-barra': [...ROW, 'espalda_baja'],
  'remo-mancuerna': ROW,
  'remo-maquina': ROW,
  'peso-muerto': ['espalda_baja', 'espalda_alta', 'cadera', 'rodilla', 'muneca'],
  encogimientos: ['cuello', 'espalda_alta'],
  'press-militar': [...PRESS, 'cuello'],
  'elevaciones-laterales': ['hombro', 'cuello'],
  'elevaciones-frontales': ['hombro'],
  'face-pull': ['hombro', 'espalda_alta'],
  pajaros: ['hombro', 'espalda_alta'],
  'aperturas-invertidas-maquina': ['hombro', 'espalda_alta'],
  fondos: PRESS,
  'extension-triceps-polea': ['codo'],
  'extension-triceps-polea-barra': ['codo'],
  'extension-triceps-polea-barra-v': ['codo'],
  'patada-burro-sobre-cabeza': ['codo', 'hombro'],
  'extension-sobre-cabeza': ['codo', 'hombro'],
  'press-frances': ['codo', 'muneca'],
  'patada-triceps': ['codo'],
  'curl-martillo': CURL,
  'curl-predicador': CURL,
  'curl-barra': CURL,
  'curl-mancuernas': CURL,
  'curl-inclinado': ['codo', 'hombro'],
  'curl-polea': CURL,
  'curl-femoral-sentado': ['rodilla'],
  'curl-femoral-tumbado': ['rodilla'],
  'sentadilla-hack': ['rodilla', 'cadera'],
  'hip-thrust': ['cadera', 'espalda_baja'],
  'peso-muerto-rumano': ['espalda_baja', 'cadera'],
  'peso-muerto-sumo': ['espalda_baja', 'cadera', 'rodilla'],
  'peso-muerto-piernas-rigidas': ['espalda_baja', 'cadera'],
  'extension-cuadriceps': ['rodilla'],
  abductor: ['cadera'],
  aductor: ['cadera'],
  sentadilla: ['rodilla', 'cadera', 'espalda_baja', 'tobillo'],
  'sentadilla-goblet': ['rodilla', 'cadera', 'tobillo'],
  prensa: ['rodilla', 'cadera'],
  zancadas: ['rodilla', 'cadera', 'tobillo'],
  'sentadilla-bulgara': ['rodilla', 'cadera', 'tobillo'],
  'pantorrilla-pie': ['tobillo'],
  'pantorrilla-sentado': ['tobillo'],
  'curl-abdomen': ['espalda_baja'],
  'elevacion-piernas': ['espalda_baja', 'cadera'],
  'elevacion-piernas-paralelas': ['espalda_baja', 'cadera', 'hombro'],
  'lenador-polea': ['espalda_baja'],
  plancha: ['hombro', 'espalda_baja'],
  'plancha-lateral': ['hombro', 'espalda_baja'],
  'hollow-hold': ['espalda_baja', 'cuello'],
  'colgarse-barra': ['hombro', 'codo', 'muneca'],
  'sentadilla-pared': ['rodilla'],
  'paseo-granjero': ['muneca', 'espalda_alta', 'espalda_baja'],
};

/** Para los ejercicios propios: la articulación que suele mover cada músculo. */
const MUSCLE_JOINTS: Record<Muscle, Joint[]> = {
  pecho: ['hombro'],
  dorsal: ['hombro'],
  espalda_media: ['espalda_alta', 'hombro'],
  trapecio: ['cuello', 'espalda_alta'],
  lumbar: ['espalda_baja'],
  deltoide_anterior: ['hombro'],
  deltoide_lateral: ['hombro'],
  deltoide_posterior: ['hombro'],
  biceps: ['codo'],
  triceps: ['codo'],
  antebrazo: ['muneca'],
  cuadriceps: ['rodilla'],
  isquios: ['rodilla', 'cadera'],
  gluteo: ['cadera'],
  aductores: ['cadera'],
  abductores: ['cadera'],
  pantorrilla: ['tobillo'],
  abdomen: ['espalda_baja'],
  oblicuos: ['espalda_baja'],
};

export type LoadedExercise = Pick<Exercise, 'id' | 'primaryMuscle' | 'secondaryMuscles'>;

/** Todas las partes que carga un ejercicio: sus articulaciones y sus músculos. */
export function partsOf(ex: LoadedExercise): BodyPart[] {
  const muscles = [ex.primaryMuscle, ...ex.secondaryMuscles];
  const joints = FACTORY_JOINTS[ex.id] ?? muscles.flatMap((m) => MUSCLE_JOINTS[m]);
  const parts = new Set<string>([...joints, ...muscles]);
  return BODY_PARTS.filter((p) => parts.has(p));
}
