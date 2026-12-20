// Anatomía: músculos y zonas. La zona de un ejercicio se deriva de su músculo principal.

export const ZONES = ['pecho', 'espalda', 'hombros', 'brazos', 'piernas', 'core'] as const;
export type Zone = (typeof ZONES)[number];

export const ZONE_LABEL: Record<Zone, string> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  brazos: 'Brazos',
  piernas: 'Piernas',
  core: 'Core',
};

const MUSCLE_DEF = {
  pecho: { label: 'Pecho', zone: 'pecho' },
  dorsal: { label: 'Dorsal', zone: 'espalda' },
  espalda_media: { label: 'Espalda media', zone: 'espalda' },
  trapecio: { label: 'Trapecio', zone: 'espalda' },
  lumbar: { label: 'Lumbar', zone: 'espalda' },
  deltoide_anterior: { label: 'Hombro frontal', zone: 'hombros' },
  deltoide_lateral: { label: 'Hombro lateral', zone: 'hombros' },
  deltoide_posterior: { label: 'Hombro posterior', zone: 'hombros' },
  biceps: { label: 'Bíceps', zone: 'brazos' },
  triceps: { label: 'Tríceps', zone: 'brazos' },
  antebrazo: { label: 'Antebrazo', zone: 'brazos' },
  cuadriceps: { label: 'Cuádriceps', zone: 'piernas' },
  isquios: { label: 'Isquiotibiales', zone: 'piernas' },
  gluteo: { label: 'Glúteo', zone: 'piernas' },
  aductores: { label: 'Aductores', zone: 'piernas' },
  abductores: { label: 'Abductores', zone: 'piernas' },
  pantorrilla: { label: 'Pantorrilla', zone: 'piernas' },
  abdomen: { label: 'Abdomen', zone: 'core' },
  oblicuos: { label: 'Oblicuos', zone: 'core' },
} as const satisfies Record<string, { label: string; zone: Zone }>;

export type Muscle = keyof typeof MUSCLE_DEF;
export const MUSCLES = Object.keys(MUSCLE_DEF) as Muscle[];

export function muscleLabel(m: Muscle): string {
  return MUSCLE_DEF[m].label;
}

export function zoneOf(m: Muscle): Zone {
  return MUSCLE_DEF[m].zone;
}

export function isMuscle(value: string): value is Muscle {
  return value in MUSCLE_DEF;
}
