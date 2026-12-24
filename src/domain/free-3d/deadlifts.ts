// Pesos muertos: la cadera va atrás, la barra sube y baja derecha pegada a las piernas.
import { type Pose, REST } from '../figure-3d/rig';
import { mix } from '../figure-3d/space';
import type { Held, Machine3D, Person, Vec3 } from '../machine-3d/types';
import { barbell, dumbbells, hungDumbbell } from './gear';
import { balanced, feet, hanging, standing, through } from './poses';

/** De arriba (0) hasta abajo (1). Los tres valores son: de pie, a mitad de camino y abajo. */
type Hinge = {
  lean: [number, number, number];
  height: [number, number, number];
  /** Cuánto pasan los hombros por delante del peso, abajo. */
  ahead: number;
  bend?: number;
  /** Separación de las manos y por dónde baja el peso. */
  side: number;
  path?: number;
  leg?: Pose['leg'];
};

const PATH = -0.13;

function hinge({ lean, height, ahead, bend = 0, side, path = PATH, leg = standing.leg }: Hinge, k: number): Pose {
  const trunk = { lean: through(k, ...lean), bend: bend * k };
  const hips = balanced(trunk, through(k, ...height), REST.hombro, mix(0, path - ahead, Math.min(1, k * 1.6)));
  return { ...trunk, hips, nod: -0.3 * k, leg, arm: hanging({ ...trunk, hips }, path, side) };
}

const BAR: Held[] = [{ pieces: barbell, by: 'both' }];
const BAR_VIEW = { fixed: [], moving: [], center: [0, 0.82, 0] as Vec3, radius: 1.16 };
const BELLS_VIEW = { fixed: [], moving: [], center: [-0.02, 0.86, 0] as Vec3, radius: 1.06 };

const cues: Person['cues'] = { espalda: 'espalda-plana', pelvis: 'cadera-atras' };

/** Desde el piso: empieza abajo. */
const FROM_FLOOR: Hinge = { lean: [0, 0.85, 1.12], height: [0.895, 0.81, 0.605], ahead: 0.04, side: 0.27 };

export const deadlift: Machine3D = {
  ...BAR_VIEW,
  person: { pose: (k) => hinge(FROM_FLOOR, 1 - k), held: BAR, cues: { ...cues, pies: 'pies-firmes' } },
  parts: ['barraLibre', 'discos'],
};

const ROMANIAN: Hinge = { lean: [0, 0.66, 1.25], height: [0.895, 0.86, 0.8], ahead: 0.1, side: 0.27 };

export const romanianDeadlift: Machine3D = {
  ...BAR_VIEW,
  person: { pose: (k) => hinge(ROMANIAN, k), held: BAR, cues: { ...cues, rodillas: 'rodillas-suaves' } },
  parts: ['barraLibre', 'discos'],
};

export const dumbbellRomanian: Machine3D = {
  ...BELLS_VIEW,
  person: {
    pose: (k) => hinge({ ...ROMANIAN, side: 0.21, path: -0.17 }, k),
    held: dumbbells,
    cues: { ...cues, rodillas: 'rodillas-suaves' },
  },
  parts: ['mancuernas'],
};

const STIFF: Hinge = { lean: [0, 0.72, 1.42], height: [0.895, 0.875, 0.84], ahead: 0.12, bend: 0.18, side: 0.27 };

export const stiffDeadlift: Machine3D = {
  ...BAR_VIEW,
  person: { pose: (k) => hinge(STIFF, k), held: BAR, cues: { ...cues, rodillas: 'rodilla-atras' } },
  parts: ['barraLibre', 'discos'],
};

export const dumbbellStiff: Machine3D = {
  ...BELLS_VIEW,
  person: {
    pose: (k) => hinge({ ...STIFF, side: 0.21, path: -0.17 }, k),
    held: dumbbells,
    cues: { ...cues, rodillas: 'rodilla-atras' },
  },
  parts: ['mancuernas'],
};

const SUMO: Hinge = {
  lean: [0, 0.55, 0.85],
  height: [0.83, 0.7, 0.475],
  ahead: 0.03,
  side: 0.15,
  leg: { ...feet(0.36), knee: [-1, 0, 1.1], toes: [-1, 0, 0.9] },
};

export const sumoDeadlift: Machine3D = {
  ...BAR_VIEW,
  person: {
    pose: (k) => hinge(SUMO, 1 - k),
    held: BAR,
    cues: { espalda: 'espalda-plana', rodillas: 'rodillas-afuera', pies: 'pies-anchos' },
  },
  parts: ['barraLibre', 'discos'],
};

export const dumbbellSumo: Machine3D = {
  ...BELLS_VIEW,
  person: {
    pose: (k) => hinge({ ...SUMO, side: 0.045, height: [0.83, 0.72, 0.5], lean: [0, 0.45, 0.7] }, 1 - k),
    held: [hungDumbbell],
    cues: { espalda: 'espalda-plana', rodillas: 'rodillas-afuera', pies: 'pies-anchos' },
  },
  parts: ['mancuernas'],
};
