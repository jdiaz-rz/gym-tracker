// El cuerpo de mujer: los mismos tramos y músculos que el de hombre, con las proporciones del «Mapa muscular de mujer».
// Los anchos se dan a las alturas del de hombre; al final todo se corre a las suyas (piernas más largas, cintura más alta).
import type { Muscle } from '../anatomy';
import { HAND, LIMBS, patchesOn } from './figure';
import type { Patch, Ring, Segment } from './mesh';

/** Cambia las medidas de un tramo, anillo por anillo. */
type Size = readonly [wide: number, front: number, back: number, x?: number];
const sized = (segment: Segment, sizes: readonly Size[]): Segment => ({
  ...segment,
  rings: segment.rings.map((ring, i) => {
    const [wide, front, back, x] = sizes[i];
    return { ...ring, wide, front, back, ...(x === undefined ? {} : { x }) };
  }),
});

const torso = sized(LIMBS.torso, [
  [0.042, 0.041, 0.046],
  [0.046, 0.041, 0.049],
  [0.076, 0.045, 0.06],
  [0.127, 0.062, 0.073],
  [0.148, 0.083, 0.086],
  [0.147, 0.093, 0.089],
  [0.129, 0.084, 0.079],
  [0.106, 0.072, 0.066],
  [0.105, 0.07, 0.065],
  [0.139, 0.078, 0.085],
  [0.173, 0.086, 0.104],
  [0.174, 0.082, 0.1],
  [0.142, 0.056, 0.088],
  [0.074, 0.03, 0.042],
]);

const arm = sized(LIMBS.arm, [
  [0.024, 0.027, 0.027, 0.16],
  [0.04, 0.042, 0.042, 0.166],
  [0.047, 0.048, 0.048, 0.174],
  [0.042, 0.045, 0.046, 0.184],
  [0.035, 0.041, 0.042, 0.197],
  [0.032, 0.039, 0.04, 0.212],
  [0.028, 0.03, 0.032, 0.226],
  [0.031, 0.031, 0.03, 0.234],
  [0.032, 0.032, 0.03, 0.247],
  [0.025, 0.025, 0.024, 0.264],
  [0.019, 0.021, 0.02, 0.279],
  [0.016, 0.021, 0.02, 0.284],
]);

const leg = sized(LIMBS.leg, [
  [0.066, 0.072, 0.084, 0.098],
  [0.094, 0.09, 0.101, 0.1],
  [0.095, 0.095, 0.093, 0.101],
  [0.085, 0.089, 0.084, 0.101],
  [0.068, 0.072, 0.067, 0.1],
  [0.051, 0.055, 0.051, 0.099],
  [0.047, 0.049, 0.048, 0.098],
  [0.051, 0.043, 0.061, 0.099],
  [0.048, 0.039, 0.06, 0.1],
  [0.036, 0.032, 0.043, 0.1],
  [0.027, 0.029, 0.032, 0.1],
  [0.026, 0.029, 0.032, 0.101],
]);

/** Achica un tramo alrededor de un punto y lo lleva a otro. */
export const moved = (
  segment: Segment,
  k: number,
  from: readonly [number, number],
  to: readonly [number, number],
): Segment => ({
  ...segment,
  rings: segment.rings.map((r) => ({
    y: to[1] + (r.y - from[1]) * k,
    x: to[0] + ((r.x ?? 0) - from[0]) * k,
    z: (r.z ?? 0) * k,
    wide: r.wide * k,
    front: r.front * k,
    back: r.back * k,
  })),
});

const head = moved(LIMBS.head, 0.93, [0, 1.822], [0, 1.818]);
const foot = moved(LIMBS.foot, 0.87, [0.111, 0], [0.101, 0]);

/** A qué altura de ella queda cada altura de él. */
type Heights = readonly (readonly [his: number, hers: number])[];
const BODY: Heights = [
  [0, 0],
  [0.1, 0.1],
  [0.47, 0.505],
  [0.8, 0.855],
  [0.92, 0.972],
  [1.1, 1.135],
  [1.28, 1.295],
  [1.5, 1.5],
  [2, 2],
];
const ARM: Heights = [
  [0, 0.04],
  [0.9, 0.94],
  [1.145, 1.168],
  [1.49, 1.49],
  [2, 2],
];
const raised = (heights: Heights, y: number) => {
  const i = Math.max(
    1,
    heights.findIndex(([his]) => y <= his),
  );
  const [[y0, h0], [y1, h1]] = [heights[i - 1], heights[i]];
  return h0 + ((y - y0) / (y1 - y0)) * (h1 - h0);
};
const raise = (segment: Segment, heights: Heights): Segment => ({
  ...segment,
  rings: segment.rings.map((r): Ring => ({ ...r, y: raised(heights, r.y) })),
});

const RAISED = new Map<Segment, readonly [Segment, Heights]>([
  [torso, [raise(torso, BODY), BODY]],
  [arm, [raise(arm, ARM), ARM]],
  [leg, [raise(leg, BODY), BODY]],
]);

/** Cuánto sobresale cada músculo comparado con el del cuerpo de hombre; los que no están, `REST`. */
const RELIEF: Partial<Record<Muscle, number>> = {
  pecho: 1.2,
  gluteo: 1,
  abductores: 1,
  cuadriceps: 0.9,
  isquios: 0.9,
  aductores: 0.9,
  pantorrilla: 0.82,
};
const REST = 0.74;

const musclesOn = (limbs: Record<'torso' | 'arm' | 'leg', Segment>) =>
  patchesOn(limbs).map((patch): Patch => ({
    ...patch,
    height: patch.height * ((patch.muscle && RELIEF[patch.muscle]) ?? REST),
  }));

const muscles = musclesOn({ torso, arm, leg }).map((patch): Patch => {
  const [on, heights] = RAISED.get(patch.on)!;
  return {
    ...patch,
    on,
    rows: patch.rows.map(([y, from, to]) => [raised(heights, y), from, to]),
  };
});

/** El pelo recogido: lo que cubre la cabeza y la cola, que baja hasta los hombros. */
export const HAIR: { patches: Patch[]; segments: Segment[] } = {
  patches: [
    {
      muscle: null,
      on: head,
      height: 0.017,
      rows: [
        [1.813, 0, 177],
        [1.785, 0, 177],
        [1.76, 24, 177],
        [1.72, 62, 177],
        [1.68, 78, 177],
        [1.645, 104, 177],
      ],
    },
  ],
  segments: [
    {
      sides: 8,
      mirrored: false,
      rings: [
        { y: 1.782, z: -0.1, wide: 0.012, front: 0.012, back: 0.012 },
        { y: 1.768, z: -0.116, wide: 0.023, front: 0.02, back: 0.02 },
        { y: 1.7, z: -0.134, wide: 0.033, front: 0.024, back: 0.026 },
        { y: 1.62, z: -0.124, wide: 0.029, front: 0.02, back: 0.024 },
        { y: 1.55, z: -0.108, wide: 0.016, front: 0.012, back: 0.014 },
        { y: 1.515, z: -0.1, wide: 0.004, front: 0.004, back: 0.004 },
      ],
    },
  ],
};

export const WOMAN: { segments: Segment[]; patches: Patch[] } = {
  segments: [
    ...[...RAISED.values()].map(([segment]) => segment),
    head,
    foot,
    ...HAND.map((s) => moved(s, 0.87, [0.321, 0.9], [0.279, 0.94])),
  ],
  patches: muscles,
};

/** Los tramos con las alturas y el centro de los de él, para el esqueleto de los ejercicios. `inward`: cuánto más
 * adentro van los brazos. */
export function womanLimbs(inward: number): { limbs: typeof LIMBS; patches: Patch[] } {
  const centered = (segment: Segment, his: Segment, shift = 0): Segment => ({
    ...segment,
    rings: segment.rings.map((r, i) => ({ ...r, x: (his.rings[i].x ?? 0) - shift })),
  });
  const limbs = {
    torso,
    arm: centered(arm, LIMBS.arm, inward),
    leg: centered(leg, LIMBS.leg),
    head,
    foot: moved(LIMBS.foot, 0.87, [0.111, 0], [0.111, 0]),
  };
  return { limbs, patches: musclesOn(limbs) };
}
