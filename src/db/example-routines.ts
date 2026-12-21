// Rutinas de ejemplo conocidas, armadas con lo que más se recomienda (no copian programas de marca):
// ejercicios grandes 3–4 × 6–10 dejando 1–2 en reserva con 2–3 min de descanso; pequeños 3 × 10–15 cerca
// del fallo con 1–1,5 min. Solo se copian a "Mis rutinas", nunca se guardan en la base tal cual.
import type { Weekday } from '@/domain/routine';

import { ARNOLD_SPLIT, FALLO, LARGO, RESERVA, type SeedDay, type SeedRoutine, s } from './routine-seed';

const day = (routineId: string, weekday: Weekday, name: string, exercises: SeedDay['exercises']): SeedDay => ({
  id: `${routineId}.d${weekday}`,
  name,
  weekday,
  exercises,
});

const PIERNA_A = [
  s('sentadilla', 4, [6, 8], RESERVA, LARGO),
  s('peso-muerto-rumano', 3, [8, 10], RESERVA, LARGO),
  s('prensa', 3, [10, 12], RESERVA),
  s('curl-femoral-sentado', 3, [10, 12], FALLO),
  s('pantorrilla-pie', 4, [10, 15], FALLO),
  s('curl-abdomen', 3, [12, 15], FALLO),
];

const PIERNA_B = [
  s('sentadilla-hack', 4, [8, 10], RESERVA, LARGO),
  s('hip-thrust', 3, [8, 10], RESERVA, LARGO),
  s('sentadilla-bulgara', 3, [8, 12], RESERVA),
  s('curl-femoral-tumbado', 3, [10, 12], FALLO),
  s('extension-cuadriceps', 3, [12, 15], FALLO),
  s('pantorrilla-sentado', 4, [12, 15], FALLO),
  s('elevacion-piernas', 3, [10, 15], FALLO),
];

const TORSO_A = [
  s('press-banca', 4, [6, 8], RESERVA, LARGO),
  s('remo-barra', 4, [6, 8], RESERVA, LARGO),
  s('press-militar', 3, [8, 10], RESERVA),
  s('jalon-pecho', 3, [8, 12], RESERVA),
  s('elevaciones-laterales', 3, [12, 15], FALLO),
  s('curl-barra', 3, [10, 12], FALLO),
  s('extension-triceps-polea', 3, [10, 12], FALLO),
];

const TORSO_B = [
  s('press-inclinado', 4, [8, 10], RESERVA),
  s('remo-sentado-polea', 4, [8, 10], RESERVA),
  s('dominadas', 3, [6, 10], RESERVA, LARGO),
  s('fondos', 3, [8, 10], RESERVA, LARGO),
  s('elevaciones-laterales', 3, [12, 15], FALLO),
  s('curl-martillo', 3, [10, 12], FALLO),
  s('extension-sobre-cabeza', 3, [10, 12], FALLO),
];

const PUSH_A = [
  s('press-banca', 4, [6, 8], RESERVA, LARGO),
  s('press-militar', 3, [8, 10], RESERVA),
  s('press-inclinado', 3, [8, 10], RESERVA),
  s('elevaciones-laterales', 4, [12, 15], FALLO),
  s('extension-triceps-polea', 3, [10, 12], FALLO),
  s('extension-sobre-cabeza', 3, [10, 12], FALLO),
];

const PULL_A = [
  s('dominadas', 4, [6, 10], RESERVA, LARGO),
  s('remo-barra', 3, [6, 8], RESERVA, LARGO),
  s('remo-sentado-polea', 3, [8, 12], RESERVA),
  s('face-pull', 3, [12, 15], FALLO),
  s('curl-barra', 3, [8, 12], FALLO),
  s('curl-martillo', 3, [10, 12], FALLO),
];

const PUSH_B = [
  s('press-inclinado', 4, [6, 10], RESERVA, LARGO),
  s('press-pecho-sentado', 3, [8, 10], RESERVA),
  s('fondos', 3, [8, 10], RESERVA, LARGO),
  s('peck-deck', 3, [12, 15], FALLO),
  s('elevaciones-laterales', 4, [12, 15], FALLO),
  s('press-frances', 3, [10, 12], FALLO),
];

const PULL_B = [
  s('jalon-pecho', 4, [8, 10], RESERVA),
  s('remo-t', 3, [8, 10], RESERVA, LARGO),
  s('remo-mancuerna', 3, [8, 12], RESERVA),
  s('aperturas-invertidas-maquina', 3, [12, 15], FALLO),
  s('curl-inclinado', 3, [10, 12], FALLO),
  s('curl-polea', 3, [12, 15], FALLO),
];

const CUERPO_COMPLETO: SeedRoutine = {
  id: 'cuerpo-completo-3',
  name: 'Cuerpo completo – 3 días',
  level: 'principiante',
  days: [
    day('cuerpo-completo-3', 1, 'Cuerpo completo A', [
      s('sentadilla', 3, [6, 10], RESERVA, LARGO),
      s('press-banca', 3, [6, 10], RESERVA, LARGO),
      s('remo-barra', 3, [8, 10], RESERVA, LARGO),
      s('elevaciones-laterales', 3, [12, 15], FALLO),
      s('curl-barra', 3, [10, 12], FALLO),
      s('curl-abdomen', 3, [12, 15], FALLO),
    ]),
    day('cuerpo-completo-3', 3, 'Cuerpo completo B', [
      s('peso-muerto-rumano', 3, [8, 10], RESERVA, LARGO),
      s('press-militar', 3, [6, 10], RESERVA, LARGO),
      s('jalon-pecho', 3, [8, 12], RESERVA),
      s('prensa', 3, [10, 12], RESERVA),
      s('extension-triceps-polea', 3, [10, 15], FALLO),
      s('pantorrilla-pie', 3, [10, 15], FALLO),
    ]),
    day('cuerpo-completo-3', 5, 'Cuerpo completo C', [
      s('hip-thrust', 3, [8, 12], RESERVA, LARGO),
      s('press-inclinado', 3, [8, 10], RESERVA),
      s('remo-sentado-polea', 3, [8, 12], RESERVA),
      s('zancadas', 3, [10, 12], RESERVA),
      s('face-pull', 3, [12, 15], FALLO),
      s('elevacion-piernas', 3, [10, 15], FALLO),
    ]),
  ],
};

const TORSO_PIERNA: SeedRoutine = {
  id: 'torso-pierna-4',
  name: 'Torso/Pierna – 4 días',
  level: 'intermedio',
  days: [
    day('torso-pierna-4', 1, 'Torso A', TORSO_A),
    day('torso-pierna-4', 2, 'Pierna A', PIERNA_A),
    day('torso-pierna-4', 4, 'Torso B', TORSO_B),
    day('torso-pierna-4', 5, 'Pierna B', PIERNA_B),
  ],
};

const PPL: SeedRoutine = {
  id: 'ppl-6',
  name: 'Push/Pull/Legs – 6 días',
  level: 'avanzado',
  days: [
    day('ppl-6', 1, 'Push A', PUSH_A),
    day('ppl-6', 2, 'Pull A', PULL_A),
    day('ppl-6', 3, 'Pierna A', PIERNA_A),
    day('ppl-6', 4, 'Push B', PUSH_B),
    day('ppl-6', 5, 'Pull B', PULL_B),
    day('ppl-6', 6, 'Pierna B', PIERNA_B),
  ],
};

/** Push, Pull y Pierna al empezar la semana, descanso el jueves, y Torso y Pierna el viernes y el sábado. */
const PPL_TORSO_PIERNA: SeedRoutine = {
  id: 'ppl-torso-pierna-5',
  name: 'Push/Pull/Legs + Torso/Pierna – 5 días',
  level: 'intermedio',
  days: [
    day('ppl-torso-pierna-5', 1, 'Push A', PUSH_A),
    day('ppl-torso-pierna-5', 2, 'Pull A', PULL_A),
    day('ppl-torso-pierna-5', 3, 'Pierna A', PIERNA_A),
    day('ppl-torso-pierna-5', 5, 'Torso B', TORSO_B),
    day('ppl-torso-pierna-5', 6, 'Pierna B', PIERNA_B),
  ],
};

/** Las que se ofrecen en "Copiar una rutina de ejemplo", de menos a más días; al final la de Julián. */
export const EXAMPLES: SeedRoutine[] = [CUERPO_COMPLETO, TORSO_PIERNA, PPL_TORSO_PIERNA, PPL, ARNOLD_SPLIT];
