// Rutina de fábrica: Arnold Split con prioridad en pecho y tríceps (lunes a sábado, domingo de descanso).
// Ids estables (ADR 0002). Los días 4–6 repiten 1–3; el día 4 no lleva press banca.
import type { Effort, OptionMode, Weekday } from '@/domain/routine';

export type SeedScheduled = {
  options: string[]; // ids de ejercicio del catálogo
  optionMode: OptionMode;
  sets: number;
  repsMin: number;
  repsMax: number;
  effort: Effort;
  restMinSec: number;
  restMaxSec: number;
  supersetGroup: number | null;
  note: string;
};

export type SeedDay = { id: string; name: string; weekday: Weekday; exercises: SeedScheduled[] };
/** Para quién es una rutina de ejemplo (se muestra al elegirla). */
export type Level = 'principiante' | 'intermedio' | 'avanzado';
export type SeedRoutine = { id: string; name: string; level: Level; days: SeedDay[] };

export const FALLO: Effort = { kind: 'fallo' };
export const RESERVA: Effort = { kind: 'reserva', min: 1, max: 2 };
export const LARGO = [120, 180] as const; // 2–3 min: banca, remo T, fondos, hack
export const CORTO = [60, 90] as const; // 1–1,5 min: el resto

export function s(
  options: string | string[],
  sets: number,
  reps: number | [number, number],
  effort: Effort,
  rest: readonly [number, number] = CORTO,
  extra: { optionMode?: OptionMode; supersetGroup?: number; note?: string } = {},
): SeedScheduled {
  const [repsMin, repsMax] = typeof reps === 'number' ? [reps, reps] : reps;
  return {
    options: typeof options === 'string' ? [options] : options,
    optionMode: extra.optionMode ?? 'elegir',
    sets,
    repsMin,
    repsMax,
    effort,
    restMinSec: rest[0],
    restMaxSec: rest[1],
    supersetGroup: extra.supersetGroup ?? null,
    note: extra.note ?? '',
  };
}

/** Pecho y espalda; el lunes lleva remo sentado en polea y el jueves pull-over (un ejercicio por puesto). */
const pechoEspalda = (espalda: string): SeedScheduled[] => [
  s('press-pecho-sentado', 3, [8, 10], FALLO),
  s('press-inclinado', 3, [8, 10], RESERVA),
  s('peck-deck', 3, [12, 15], FALLO),
  s('remo-t', 4, [6, 8], RESERVA, LARGO),
  s('jalon-pecho', 3, [8, 10], RESERVA),
  s(espalda, 3, [10, 12], FALLO),
  s('extension-lumbar', 3, [10, 12], FALLO),
];

const PECHO_ESPALDA: SeedScheduled[] = [
  s('press-banca', 4, [4, 6], RESERVA, LARGO),
  ...pechoEspalda('remo-sentado-polea'),
];
const PECHO_ESPALDA_SIN_BANCA = pechoEspalda('pull-over');

const BRAZO_HOMBRO: SeedScheduled[] = [
  s('fondos', 3, [6, 10], RESERVA, LARGO, { note: 'Con lastre' }),
  s('patada-burro-sobre-cabeza', 3, [10, 12], FALLO, CORTO, { supersetGroup: 1, note: 'En polea' }),
  s('extension-triceps-polea', 3, [10, 12], FALLO, CORTO, { supersetGroup: 1, note: 'No unilateral' }),
  s('extension-sobre-cabeza', 3, [10, 12], FALLO),
  s('press-militar', 3, [6, 8], RESERVA),
  s('elevaciones-laterales', 4, [12, 15], FALLO),
  s('curl-martillo', 3, 10, FALLO),
  s('curl-predicador', 3, [10, 12], FALLO),
];

/** Pierna; el miércoles lleva hip thrust y el sábado peso muerto rumano. */
function pierna(cadera: string): SeedScheduled[] {
  return [
    s('curl-femoral-sentado', 3, [10, 12], FALLO),
    s('sentadilla-hack', 4, [6, 10], RESERVA, LARGO),
    s(cadera, 3, [8, 10], RESERVA),
    s('extension-cuadriceps', 3, [12, 15], FALLO),
    s('abductor', 3, 15, FALLO),
    s('aductor', 3, 15, FALLO),
    s('elevaciones-laterales', 3, 15, FALLO),
    s('curl-abdomen', 3, 15, FALLO),
  ];
}

export const ARNOLD_SPLIT: SeedRoutine = {
  id: 'arnold-split',
  name: 'Arnold Split – Prioridad pecho y tríceps',
  level: 'avanzado',
  days: [
    { id: 'arnold-split.d1', name: 'Pecho/Espalda', weekday: 1, exercises: PECHO_ESPALDA },
    { id: 'arnold-split.d2', name: 'Brazo/Hombro', weekday: 2, exercises: BRAZO_HOMBRO },
    {
      id: 'arnold-split.d3',
      name: 'Pierna',
      weekday: 3,
      exercises: pierna('hip-thrust'),
    },
    { id: 'arnold-split.d4', name: 'Pecho/Espalda', weekday: 4, exercises: PECHO_ESPALDA_SIN_BANCA },
    { id: 'arnold-split.d5', name: 'Brazo/Hombro', weekday: 5, exercises: BRAZO_HOMBRO },
    {
      id: 'arnold-split.d6',
      name: 'Pierna',
      weekday: 6,
      exercises: pierna('peso-muerto-rumano'),
    },
  ],
};
