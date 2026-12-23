// Fichas de los deportes. Para agregar uno que mida distancia y tiempo (o solo tiempo) basta con su ficha aquí
// y su nombre en los textos: el menú, el registro, el historial y el calendario salen de la ficha.

/** Cómo se dice lo rápido que fue: minutos por kilómetro o kilómetros por hora. */
export type SpeedMeasure = 'ritmo' | 'velocidad';

export type OutingSport = {
  id: string;
  /** Nombre del ícono en Ionicons. */
  icon: 'walk-outline' | 'bicycle-outline';
  /** Se puede medir con el GPS del celular. */
  gps: boolean;
  /** Mide distancia; si no, solo tiempo. */
  distance: boolean;
  speed: SpeedMeasure | null;
  /** Mide metros de subida. */
  climb: boolean;
};

/** Los deportes que se anotan por salidas. Gym no está: tiene sus propias pantallas. */
export const OUTING_SPORTS = [
  { id: 'running', icon: 'walk-outline', gps: true, distance: true, speed: 'ritmo', climb: false },
  { id: 'ciclismo', icon: 'bicycle-outline', gps: true, distance: true, speed: 'velocidad', climb: true },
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
