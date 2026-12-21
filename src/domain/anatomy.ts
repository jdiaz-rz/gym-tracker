// Anatomía: músculos y zonas. La zona de un ejercicio se deriva de su músculo principal.

export const ZONES = ['pecho', 'espalda', 'hombros', 'brazos', 'piernas', 'core'] as const;
export type Zone = (typeof ZONES)[number];

const MUSCLE_DEF = {
  pecho: { zone: 'pecho' },
  dorsal: { zone: 'espalda' },
  espalda_media: { zone: 'espalda' },
  trapecio: { zone: 'espalda' },
  lumbar: { zone: 'espalda' },
  deltoide_anterior: { zone: 'hombros' },
  deltoide_lateral: { zone: 'hombros' },
  deltoide_posterior: { zone: 'hombros' },
  biceps: { zone: 'brazos' },
  triceps: { zone: 'brazos' },
  antebrazo: { zone: 'brazos' },
  cuadriceps: { zone: 'piernas' },
  isquios: { zone: 'piernas' },
  gluteo: { zone: 'piernas' },
  aductores: { zone: 'piernas' },
  abductores: { zone: 'piernas' },
  pantorrilla: { zone: 'piernas' },
  abdomen: { zone: 'core' },
  oblicuos: { zone: 'core' },
} as const satisfies Record<string, { zone: Zone }>;

export type Muscle = keyof typeof MUSCLE_DEF;
export const MUSCLES = Object.keys(MUSCLE_DEF) as Muscle[];

export function zoneOf(m: Muscle): Zone {
  return MUSCLE_DEF[m].zone;
}

export function isMuscle(value: string): value is Muscle {
  return value in MUSCLE_DEF;
}
