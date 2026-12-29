// Fichas de los deportes. Para agregar uno que mida distancia y tiempo (o solo tiempo) basta con su ficha aquí
// y su nombre en los textos: el menú, el registro, el historial y el calendario salen de la ficha.

import { BY_BIKE, type EffortBySpeed, ON_FOOT, WALKING } from './calories';

/** Cómo se dice lo rápido que fue: minutos por kilómetro o kilómetros por hora. */
export type SpeedMeasure = 'ritmo' | 'velocidad';

export type OutingSport = {
  id: string;
  /** Nombre del icono de la app. */
  icon: 'running' | 'walking' | 'cycling';
  /** Se puede medir con el GPS del celular. */
  gps: boolean;
  /** Mide distancia; si no, solo tiempo. */
  distance: boolean;
  speed: SpeedMeasure | null;
  /** Distancias, en metros, con su propia marca de «la más rápida». */
  fastestOver: readonly number[];
  /** Mide metros de subida. */
  climb: boolean;
  /** Distancias a un toque al planear, en km. */
  planKm: readonly number[];
  /** Minutos por km a ojo, para comparar en una gráfica una salida por tiempo con una por distancia. */
  minPerKm: number;
  /** En cuántos metros se redondea lo que propone la app. */
  planStepM: number;
  /** Al subir, ninguna salida pasa mucho a la más larga del último mes: corriendo, ahí es donde más se lesiona la gente. */
  guardLongest: boolean;
  /** Cada tres semanas seguidas se sugiere una más suave. Caminar no desgasta tanto como para necesitarla. */
  softWeeks: boolean;
  /** Se puede salir con intervalos: tramos rápidos y suaves. */
  intervals: boolean;
  /** Cada cuántos metros hay un parcial y su aviso. */
  splitM: number;
  /** Cuánto se gasta a cada velocidad, para las calorías; null si no se pueden sacar así. */
  effort: EffortBySpeed | null;
};

/** Los deportes que se anotan por salidas. Gym no está: tiene sus propias pantallas. */
export const OUTING_SPORTS = [
  {
    id: 'running',
    icon: 'running',
    gps: true,
    distance: true,
    speed: 'ritmo',
    // La media y la maratón van en 21 y 42 cerrados: a mano casi nadie escribe 21,0975.
    fastestOver: [1000, 5000, 10000, 21000, 42000],
    climb: false,
    planKm: [3, 5, 8, 10],
    minPerKm: 6,
    planStepM: 500,
    guardLongest: true,
    softWeeks: true,
    intervals: true,
    splitM: 1000,
    effort: ON_FOOT,
  },
  {
    id: 'caminata',
    icon: 'walking',
    gps: true,
    distance: true,
    speed: 'ritmo',
    fastestOver: [1000, 5000, 10000],
    climb: false,
    planKm: [2, 3, 5, 8],
    minPerKm: 11,
    planStepM: 500,
    guardLongest: false,
    softWeeks: false,
    intervals: false,
    splitM: 1000,
    effort: WALKING,
  },
  {
    id: 'ciclismo',
    icon: 'cycling',
    gps: true,
    distance: true,
    speed: 'velocidad',
    fastestOver: [5000, 20000, 40000, 100000],
    climb: true,
    planKm: [10, 20, 30, 50],
    minPerKm: 3,
    planStepM: 1000,
    guardLongest: false,
    softWeeks: true,
    intervals: true,
    // En bici un kilómetro se va en dos minutos: avisar en cada uno cansa.
    splitM: 5000,
    effort: BY_BIKE,
  },
] as const satisfies readonly OutingSport[];

export type OutingSportId = (typeof OUTING_SPORTS)[number]['id'];
export type SportId = 'gym' | OutingSportId;

/** La ficha de un deporte por salidas, o null si es Gym o no existe en esta versión. */
export function outingSport(id: string | null | undefined): (OutingSport & { id: OutingSportId }) | null {
  return OUTING_SPORTS.find((s) => s.id === id) ?? null;
}

/** El deporte guardado; si no hay o ya no existe, Gym. */
export function parseSport(value: string | null): SportId {
  return outingSport(value)?.id ?? 'gym';
}
