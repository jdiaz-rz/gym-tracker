// Pecho con peso libre.
import { mix, mix3 } from '../figure-3d/space';
import type { Cue, Held, Machine3D, PartTip, Piece, Vec3 } from '../machine-3d/types';
import { barbell, dumbbells } from './gear';
import { type Body, BACK, IN, onBench, shoulderOf } from './poses';
import { BENCH, declineBench, flatBench, inclineBench, uprights } from './stands';

/** Acostado boca arriba en el banco, con los pies en el piso. */
export const lying = {
  hips: [-0.25, BENCH + 0.135, 0] as Vec3,
  lean: -Math.PI / 2,
  leg: { ankle: [-0.66, 0.085, 0.2] as Vec3, knee: [-0.6, 1, 0.12] as Vec3, toes: [-1, 0, 0.2] as Vec3 },
};
export const lyingShoulder = shoulderOf(lying);
export const underBody = flatBench(-0.42, 0.78);

type Bench = {
  body: Body & { leg: typeof lying.leg };
  fixed: Piece[];
  held: Held[];
  /** Desde el hombro: la mano arriba y abajo. */
  top: Vec3;
  low: Vec3;
  elbow?: Vec3;
  manos?: Cue;
  codos?: Cue;
  tips: Machine3D['tips'];
  center: Vec3;
  radius: number;
};

/** Empujar el peso desde el pecho. */
export function press({
  body,
  fixed,
  held,
  top,
  low,
  elbow = [-0.55, -1, 0.15],
  manos,
  codos,
  ...view
}: Bench): Machine3D {
  const [x, y] = shoulderOf(body);
  const at = ([a, b, z]: Vec3): Vec3 => [x + a, y + b, z];
  return {
    fixed,
    moving: [],
    person: {
      pose: (k) => ({ ...body, arm: { grip: mix3(at(top), at(low), k), elbow, thumb: IN } }),
      held,
      cues: { manos: manos ?? 'manos-empuje', codos: codos ?? 'codos-45', espalda: 'omoplatos', pies: 'pies-firmes' },
    },
    parts: held === dumbbells ? ['mancuernas', 'bancoLibre'] : ['barraLibre', 'discos', 'bancoLibre', 'soportes'],
    ...view,
  };
}

const BAR: Held[] = [{ pieces: barbell, by: 'both' }];
const barTo = (barraLibre: PartTip, bancoLibre?: PartTip): Machine3D['tips'] => ({ barraLibre, bancoLibre });
const [flatX, flatY] = lyingShoulder;
const FLAT = { body: lying, center: [0.02, 0.68, 0] as Vec3, radius: 1.12 };

const rack = [...underBody, ...uprights(flatX + 0.2, flatY + 0.485)];

export const benchPress = press({
  ...FLAT,
  fixed: rack,
  held: BAR,
  top: [-0.01, 0.565, 0.4],
  low: [-0.13, 0.165, 0.4],
  tips: barTo('barra-pecho'),
});

export const closeGripPress = press({
  ...FLAT,
  fixed: rack,
  held: BAR,
  top: [-0.01, 0.605, 0.2],
  low: [-0.17, 0.165, 0.2],
  elbow: [-1, -0.7, 0.12],
  manos: 'manos-cerrado',
  codos: 'codos-cerca',
  tips: barTo('barra-cerrado'),
});

export const dumbbellPress = press({
  ...FLAT,
  fixed: underBody,
  held: dumbbells,
  top: [-0.01, 0.6, 0.2],
  low: [-0.1, 0.13, 0.42],
  tips: {},
  center: [-0.02, 0.62, 0],
  radius: 0.95,
});

const RISE = 0.6;
const inclined = onBench(-0.12, RISE);
const inclinedShoulder = shoulderOf(inclined);
const INCLINE = {
  body: inclined,
  center: [0.02, 0.78, 0] as Vec3,
  top: [-0.02, 0.57, 0.4] as Vec3,
  low: [-0.17, 0.09, 0.4] as Vec3,
  elbow: [-0.35, -1, 0.15] as Vec3,
};

export const inclinePress = press({
  ...INCLINE,
  fixed: [...inclineBench(-0.12, RISE), ...uprights(inclinedShoulder[0] + 0.3, inclinedShoulder[1] + 0.48)],
  held: BAR,
  tips: barTo('barra-pecho-alto', 'banco-inclinado'),
  radius: 1.18,
});

export const inclineDumbbellPress = press({
  ...INCLINE,
  fixed: inclineBench(-0.12, RISE),
  held: dumbbells,
  top: [-0.02, 0.6, 0.2],
  low: [-0.14, 0.07, 0.42],
  tips: { bancoLibre: 'banco-inclinado' },
  center: [-0.05, 0.72, 0],
  radius: 1.02,
});

const DROP = 0.3;
const [declineX, declineY] = [-0.3, 0.72];
const declined = {
  hips: [declineX + 0.16, declineY + 0.09, 0] as Vec3,
  lean: -Math.PI / 2 - DROP,
  leg: { ankle: [-0.62, 0.42, 0.13] as Vec3, knee: [-1, 1, 0.1] as Vec3, toes: [-1, -0.25, 0.1] as Vec3 },
};
const declinedShoulder = shoulderOf(declined);

export const declinePress = press({
  body: declined,
  fixed: [
    ...declineBench(declineX, declineY, DROP),
    ...uprights(declinedShoulder[0] + 0.24, declinedShoulder[1] + 0.485),
  ],
  held: BAR,
  top: [-0.03, 0.565, 0.4],
  low: [-0.2, 0.2, 0.4],
  tips: barTo('barra-pecho'),
  center: [0.02, 0.7, 0],
  radius: 1.14,
});

export const dumbbellFly: Machine3D = {
  fixed: underBody,
  moving: [],
  person: {
    pose: (k) => {
      // El brazo abre en arco, con el codo siempre igual de doblado.
      const open = mix(0.08, 1.42, k);
      const out: Vec3 = [-0.08 * k, Math.cos(open) * 0.56, Math.sin(open) * 0.56];
      const elbow: Vec3 = [-0.2, -Math.sin(open), Math.cos(open)];
      return {
        ...lying,
        arm: {
          grip: [flatX + out[0], flatY + out[1], 0.2 + out[2]],
          elbow,
          thumb: BACK,
        },
      };
    },
    held: dumbbells,
    cues: { codos: 'codos-doblados', espalda: 'omoplatos', pies: 'pies-firmes' },
  },
  parts: ['mancuernas', 'bancoLibre'],
  center: [-0.02, 0.62, 0],
  radius: 1,
};
