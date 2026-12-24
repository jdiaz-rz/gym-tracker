// Tríceps con peso libre.
import { type Pose, REST, onTrunk, reach } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import type { Held, Machine3D, Vec3 } from '../machine-3d/types';
import { FROM_BEHIND, kneeling, sideBench } from './back';
import { lying, lyingShoulder, underBody } from './chest';
import { dumbbell, dumbbells, ezBar, hungDumbbell } from './gear';
import { type Body, FRONT, IN, UP, hipOf, hipsFor, legTo, neutral, shoulderOf, standing } from './poses';
import { dipBars } from './stands';

const BARS = 1.15;

export const dip: Machine3D = {
  fixed: dipBars(BARS, 0.28),
  moving: [],
  person: {
    pose: (k) => {
      const trunk = { lean: mix(0.05, 0.38, k) };
      const hips = hipsFor(trunk, REST.hombro, [mix(-0.02, -0.1, k), BARS + mix(0.6, 0.24, k), 0.2]);
      const body: Body = { ...trunk, hips: [hips[0], hips[1], 0] };
      return {
        ...body,
        arm: { grip: [0, BARS, 0.28], elbow: [1, 0.2, 0.25], thumb: FRONT },
        leg: legTo(hipOf(body), [-0.1, -1, 0], 1.35),
      };
    },
    held: [],
    cues: { codos: 'codos-90', hombros: 'hombros-abajo', espalda: 'torso-fondos' },
  },
  parts: ['paralelas'],
  center: [0.05, 1.03, 0],
  radius: 1.24,
};

const cues = { codos: 'codos-juntos', espalda: 'espalda-banco', pies: 'pies-firmes' } as const;
const UPPER: Vec3 = [0.22, 1, 0];

/** Acostado: el brazo se queda quieto y la mano baja hacia la frente. */
export const ezSkull: Machine3D = {
  fixed: underBody,
  moving: [],
  person: {
    pose: (k) => {
      const [x, y] = reach(lyingShoulder, UPPER, mix(0.12, 1.85, k), FRONT);
      return { ...lying, arm: { grip: [x, y, 0.15], elbow: [-1, 0.1, 0.2], thumb: IN } };
    },
    held: [{ pieces: ezBar, by: 'both' }],
    cues,
  },
  parts: ['barraLibre', 'discos', 'bancoLibre'],
  center: [0.02, 0.62, 0],
  radius: 1,
};

export const dumbbellSkull: Machine3D = {
  ...ezSkull,
  person: {
    pose: (k) => {
      const angle = mix(0.12, 1.85, k);
      const grip = reach(lyingShoulder, UPPER, angle, FRONT);
      return { ...lying, arm: { grip, elbow: FRONT, thumb: neutral(UPPER, angle, FRONT) } };
    },
    held: dumbbells,
    cues,
  },
  parts: ['mancuernas', 'bancoLibre'],
};

/** De pie, con el peso detrás de la cabeza. */
const overhead = (held: Held, side: number, straight: number, thumb: Vec3, parts: Machine3D['parts']): Machine3D => ({
  fixed: [],
  moving: [],
  person: {
    pose: (k) => {
      const [x, y] = reach(shoulderOf(standing), [mix(-0.03, 0.03, k), 1, 0], mix(2.15, straight, k), FRONT);
      return { ...standing, nod: 0.08, arm: { grip: [x, y, side], elbow: [-1, 0.2, 0.35], thumb } };
    },
    held: [held],
    cues: { codos: 'codos-juntos', espalda: 'cuerpo-derecho' },
  },
  parts,
  yaw: FROM_BEHIND,
  center: [0, 1.08, 0],
  radius: 1.18,
});

export const dumbbellExtension = overhead(hungDumbbell, 0.05, 0.62, [1, 0, 0], ['mancuernas']);
export const ezExtension = overhead({ pieces: ezBar, by: 'both' }, 0.15, 0.3, IN, ['barraLibre', 'discos']);

const bent = kneeling(1.4);

export const kickback: Machine3D = {
  fixed: sideBench,
  moving: [],
  person: {
    pose: (k): Pose => {
      const [x, y] = onTrunk(bent, [0.02, 1.13, 0.25]);
      const [sx, sy, sz] = shoulderOf(bent);
      const dir: Vec3 = [x - sx, y - sy, 0.25 - sz];
      const angle = mix(1.5, 0.12, k);
      return { ...bent, arm: { grip: reach([sx, sy, sz], dir, angle, UP), elbow: UP, thumb: neutral(dir, angle, UP) } };
    },
    held: [{ pieces: dumbbell, by: 'left' }],
    cues: { codos: 'codos-costilla', espalda: 'espalda-plana', hombros: 'hombros-abajo' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  center: [-0.16, 0.56, -0.04],
  radius: 0.82,
};
