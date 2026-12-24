// Pierna y glúteo con peso libre.
import { type Pose, onTrunk } from '../figure-3d/rig';
import { add, mix, turned, leaning } from '../figure-3d/space';
import type { Held, Machine3D, Person, Vec3 } from '../machine-3d/types';
import { barbell, dumbbells, hungDumbbell } from './gear';
import { type Body, FRONT, IN, balanced, hanging, hipsFor, onToes, shoulderOf } from './poses';
import { BENCH, crossBench } from './stands';

/** Dónde va la barra en la espalda de pie: sobre los trapecios, no sobre el cuello. */
const ON_BACK: Vec3 = [0.128, 1.462, 0];
/** La barra baja derecha sobre la mitad del pie. */
const MIDFOOT = -0.05;

const BAR: Held[] = [{ pieces: barbell, by: 'both' }];

/** Las manos sobre la barra que va en la espalda. */
function onBar(body: Body): Pose['arm'] {
  const [x, y] = onTrunk(body, ON_BACK);
  return { grip: [x, y, 0.36], elbow: [0.5, -1, 0.1], thumb: IN };
}

const wide = { ankle: [0, 0.085, 0.19] as Vec3, knee: [-1, 0, 0.5] as Vec3, toes: [-1, 0, 0.45] as Vec3 };

export const barbellSquat: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => {
      const trunk = { lean: mix(0.09, 0.78, k), bend: -0.08 * k };
      const body = { ...trunk, hips: balanced(trunk, mix(0.885, 0.4, k), ON_BACK, MIDFOOT) };
      return { ...body, nod: -0.4 * k, arm: onBar(body), leg: wide };
    },
    held: BAR,
    cues: { rodillas: 'rodillas-punta', espalda: 'espalda-derecha', pies: 'talones' },
  },
  parts: ['barraLibre', 'discos'],
  tips: { barraLibre: 'barra-trapecios' },
  center: [0, 0.92, 0],
  radius: 1.2,
};

export const gobletSquat: Machine3D = {
  fixed: [],
  moving: [],
  person: {
    pose: (k) => {
      const trunk = { lean: mix(0.02, 0.55, k), bend: -0.05 * k };
      const body = { ...trunk, hips: balanced(trunk, mix(0.885, 0.39, k), [0, 1.3, 0], mix(-0.01, -0.08, k)) };
      const [x, y] = onTrunk(body, [-0.24, 1.38, 0]);
      return {
        ...body,
        nod: -0.3 * k,
        arm: { grip: [x, y, 0.05], elbow: [0, -1, 0.35], thumb: [1, 0, 0] },
        leg: wide,
      };
    },
    held: [hungDumbbell],
    cues: { rodillas: 'rodillas-punta', codos: 'codos-goblet', pies: 'talones' },
  },
  parts: ['mancuernas'],
  center: [0, 0.92, 0],
  radius: 1.04,
};

type Split = { front: number; back: Pose['leg']; low: number; high: number; barbell?: boolean };

/** Un pie adelante y otro atrás; se baja derecho. La pierna de adelante es la izquierda. */
function split({ front, back, low, high, barbell: bar }: Split, k: number): Pose {
  const body: Body = { lean: mix(0.05, 0.14, k), hips: [0, mix(high, low, k), 0] };
  return {
    ...body,
    arm: bar ? onBar(body) : hanging(body, shoulderOf(body)[0], 0.33, FRONT),
    leg: { ankle: [front, 0.085, 0.1], knee: [-1, 0, 0.05], toes: FRONT },
    rightLeg: back,
  };
}

const lunge = (barbell: boolean) => (k: number) =>
  split({ front: -0.37, back: onToes(0.33, -0.1, 0.95, [-0.4, -1, 0]), low: 0.52, high: 0.76, barbell }, k);

const lungeCues: Person['cues'] = { rodillas: 'rodilla-adelante', espalda: 'cuerpo-derecho', pies: 'pies-zancada' };

export const barbellLunge: Machine3D = {
  fixed: [],
  moving: [],
  person: { pose: lunge(true), held: BAR, cues: lungeCues },
  parts: ['barraLibre', 'discos'],
  tips: { barraLibre: 'barra-trapecios' },
  center: [0, 0.85, 0],
  radius: 1.15,
};

export const dumbbellLunge: Machine3D = {
  fixed: [],
  moving: [],
  person: { pose: lunge(false), held: dumbbells, cues: lungeCues },
  parts: ['mancuernas'],
  center: [0, 0.85, 0],
  radius: 1,
};

export const bulgarianSquat: Machine3D = {
  fixed: crossBench(0.62),
  moving: [],
  person: {
    pose: (k) =>
      split(
        {
          front: -0.27,
          back: { ankle: [0.55, BENCH + 0.06, -0.1], knee: [-0.5, -1, 0], toes: [1, 0, 0], instep: [0, -1, 0] },
          low: 0.5,
          high: 0.8,
        },
        k,
      ),
    held: dumbbells,
    cues: { rodillas: 'rodilla-adelante', espalda: 'cuerpo-derecho', pies: 'pie-atras' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  tips: { bancoLibre: 'banco-pie' },
  center: [0.12, 0.85, 0],
  radius: 1.05,
};

export const hipThrust: Machine3D = {
  fixed: crossBench(0.5),
  moving: [],
  person: {
    pose: (k) => {
      const lean = mix(-0.95, -Math.PI / 2, k);
      // Los omóplatos giran sobre el borde del banco.
      const hips = hipsFor({ lean }, [0.12, 1.33, 0], [0.42, BENCH, 0]);
      const bar = add(hips, turned(leaning(lean), [-0.17, 0.03, 0]));
      return {
        lean,
        hips,
        nod: 0.45,
        arm: { grip: [bar[0], bar[1], 0.4], elbow: [0.8, 0.1, 0.8], thumb: IN },
        leg: { ankle: [-0.43, 0.085, 0.17], knee: [-0.4, 1, 0.1], toes: [-1, 0, 0.25] },
      };
    },
    held: BAR,
    cues: { pelvis: 'cadera-sube', rodillas: 'rodillas-90', cabeza: 'mirada' },
  },
  parts: ['barraLibre', 'discos', 'bancoLibre'],
  tips: { barraLibre: 'barra-cadera', bancoLibre: 'banco-espalda' },
  center: [0.1, 0.4, 0.03],
  radius: 0.85,
};
