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
export type SeedRoutine = { id: string; name: string; days: SeedDay[] };

const FALLO: Effort = { kind: 'fallo' };
const RESERVA: Effort = { kind: 'reserva', min: 1, max: 2 };
const LARGO = [120, 180] as const; // 2–3 min: banca, remo T, fondos, hack
const CORTO = [60, 90] as const; // 1–1,5 min: el resto

function s(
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

const PECHO_ESPALDA_SIN_BANCA: SeedScheduled[] = [
  s('press-pecho-sentado', 3, [8, 10], FALLO),
  s('press-inclinado', 3, [8, 10], RESERVA),
  s('peck-deck', 3, [12, 15], FALLO),
  s('remo-t', 4, [6, 8], RESERVA, LARGO),
  s('jalon-pecho', 3, [8, 10], RESERVA),
  s(['remo-sentado-polea', 'pull-over'], 3, [10, 12], FALLO),
  s('extension-lumbar', 3, [10, 12], FALLO),
];

const PECHO_ESPALDA: SeedScheduled[] = [s('press-banca', 4, [4, 6], RESERVA, LARGO), ...PECHO_ESPALDA_SIN_BANCA];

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

function pierna(alternancia: string[]): SeedScheduled[] {
  return [
    s('curl-femoral-sentado', 3, [10, 12], FALLO),
    s('sentadilla-hack', 4, [6, 10], RESERVA, LARGO),
    s(alternancia, 3, [8, 10], RESERVA, CORTO, { optionMode: 'alternar' }),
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
  days: [
    { id: 'arnold-split.d1', name: 'Día 1 – Pecho/Espalda', weekday: 1, exercises: PECHO_ESPALDA },
    { id: 'arnold-split.d2', name: 'Día 2 – Brazo/Hombro', weekday: 2, exercises: BRAZO_HOMBRO },
    {
      id: 'arnold-split.d3',
      name: 'Día 3 – Pierna',
      weekday: 3,
      exercises: pierna(['hip-thrust', 'peso-muerto-rumano']),
    },
    { id: 'arnold-split.d4', name: 'Día 4 – Pecho/Espalda', weekday: 4, exercises: PECHO_ESPALDA_SIN_BANCA },
    { id: 'arnold-split.d5', name: 'Día 5 – Brazo/Hombro', weekday: 5, exercises: BRAZO_HOMBRO },
    {
      id: 'arnold-split.d6',
      name: 'Día 6 – Pierna',
      weekday: 6,
      exercises: pierna(['peso-muerto-rumano', 'hip-thrust']),
    },
  ],
};
