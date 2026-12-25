// La mano que agarra: el dorso, cuatro dedos que rodean la barra y el pulgar por el otro lado. Se dibuja alrededor del
// centro de lo que agarra, así que con girarla se ve hacia dónde mira la palma.
import { type Mesh, type Point, emptyMesh, face, joined, smooth, withMirror } from '../body-3d/mesh';
import { type Build, PALM } from './rig';
import { across, add, cross, scale, sub, unit } from './space';
import type { Vec3 } from '../machine-3d/types';

/** Un punto de la mano desde el centro de la barra: hacia los nudillos, hacia el pulgar y hacia el dorso. */
type Local = readonly [knuckles: number, thumb: number, back: number];
/** Un corte de un dedo o de la palma: su centro, medio ancho y medio grueso. */
type Cut = readonly [at: Local, wide: number, thick: number];

/** Empieza más delgada que la muñeca, escondida en ella, y va saliendo: así no se nota dónde se unen. */
const BACK_OF_HAND: Cut[] = [
  [[-0.082, 0, 0], 0.023, 0.021],
  [[-0.064, 0, 0], 0.0275, 0.0245],
  [[-0.046, 0.001, 0.003], 0.032, 0.0255],
  [[-0.026, 0.001, 0.016], 0.037, 0.02],
  [[-0.004, 0.001, 0.028], 0.041, 0.0135],
  [[0.011, 0.001, 0.029], 0.0405, 0.0115],
  [[0.021, 0.001, 0.024], 0.036, 0.008],
];

/** Un dedo alrededor de la barra; `size` acorta los de los lados. */
const finger = (side: number, size: number): Cut[] =>
  (
    [
      [0.004, 0.031, 0.95],
      [0.021 * size, 0.0285, 1.08],
      [0.035 * size, 0.013, 1.04],
      [0.036 * size, -0.006, 1.02],
      [0.022, -0.025, 1],
      [0.003, -0.0295, 0.96],
      [-0.01, -0.0255, 0.82],
      [-0.0155, -0.0215, 0.4],
    ] as const
  ).map(([knuckles, back, k]) => [[knuckles, side, back], 0.0099 * k, 0.0098 * k]);

const THUMB: Cut[] = [
  [[-0.07, 0.008, 0.002], 0.015, 0.016],
  [[-0.052, 0.022, 0], 0.0185, 0.0185],
  [[-0.034, 0.037, -0.005], 0.017, 0.016],
  [[-0.018, 0.0475, -0.021], 0.0125, 0.0118],
  [[-0.002, 0.045, -0.035], 0.0112, 0.0105],
  [[0.012, 0.0365, -0.042], 0.0095, 0.0088],
  [[0.019, 0.032, -0.0435], 0.0045, 0.0042],
];

const SIDES = 10;
/** En cuántos pedazos se parte el paso de un corte al siguiente: más es más suave. */
const STEPS = 2;

/** Los mismos cortes con otros en medio, siguiendo la curva. */
function softened(cuts: Cut[]): Cut[] {
  const at = (i: number) => cuts[Math.min(cuts.length - 1, Math.max(0, i))];
  return cuts.flatMap((_, i) => {
    if (i === cuts.length - 1) return [cuts[i]];
    return Array.from({ length: STEPS }, (__, j): Cut => {
      const mid = (of: (cut: Cut) => number) =>
        smooth(of(at(i - 1)), of(at(i)), of(at(i + 1)), of(at(i + 2)), j / STEPS);
      return [[mid((c) => c[0][0]), mid((c) => c[0][1]), mid((c) => c[0][2])], mid((c) => c[1]), mid((c) => c[2])];
    });
  });
}

/** Un tubo de facetas que pasa por los cortes, cerrado en las puntas. Los costados van en sombra: separan los dedos. */
function tube(cuts: Cut[], put: (p: Local) => Vec3, wideWay: Vec3): Mesh {
  const out = emptyMesh();
  const centers = cuts.map(([at]) => put(at));
  const rings = cuts.map(([, wide, thick], i) => {
    const axis = unit(sub(centers[Math.min(i + 1, cuts.length - 1)], centers[Math.max(i - 1, 0)]));
    const side = across(wideWay, axis);
    const up = cross(axis, side);
    return Array.from({ length: SIDES + 1 }, (_, j) => {
      const angle = ((j + 0.5) * 2 * Math.PI) / SIDES;
      const [s, u] = [Math.cos(angle), Math.sin(angle)];
      const at = add(add(centers[i], side, wide * 1.04 * s), up, thick * 1.04 * u);
      return { at: [...at] as Point, shade: Math.min(1, Math.abs(u) * 1.3) };
    });
  });
  for (let i = 1; i < rings.length; i++) {
    const core = [...scale(add(centers[i - 1], centers[i]), 0.5)] as Point;
    for (let j = 1; j <= SIDES; j++) {
      const [a, b, c, d] = [rings[i - 1][j - 1], rings[i - 1][j], rings[i][j - 1], rings[i][j]];
      face(out, core, [a.at, b.at, c.at], [a.shade, b.shade, c.shade]);
      face(out, core, [b.at, d.at, c.at], [b.shade, d.shade, c.shade]);
    }
  }
  for (const [end, inner] of [
    [0, 1],
    [rings.length - 1, rings.length - 2],
  ])
    for (let j = 1; j <= SIDES; j++)
      face(
        out,
        [...centers[inner]] as Point,
        [[...centers[end]] as Point, rings[end][j - 1].at, rings[end][j].at],
        [1, 1, 1],
      );
  return out;
}

/** Las dos manos cerradas de un cuerpo de pie, en las medidas del cuerpo de Progreso (x afuera, z al frente). */
export function gripMesh(build: Build, size: number): Mesh {
  // Del esqueleto (mira hacia -x) al cuerpo (mira hacia +z).
  const body = ([x, y, z]: Vec3): Vec3 => [z, y, -x];
  const [elbow, wrist] = [body(build.codo), body(build.muneca)];
  const knuckles = unit(sub(wrist, elbow));
  const thumb = across([0, 0, 1], knuckles);
  const back = cross(thumb, knuckles);
  const center = add(wrist, knuckles, PALM);
  const put = ([a, t, b]: Local): Vec3 => add(add(add(center, knuckles, a * size), thumb, t * size), back, b * size);
  const cut = (cuts: Cut[]): Cut[] => cuts.map(([at, wide, thick]) => [at, wide * size, thick * size]);
  const parts = [
    BACK_OF_HAND,
    finger(0.031, 0.96),
    finger(0.0105, 1.04),
    finger(-0.01, 1),
    finger(-0.029, 0.88),
    THUMB,
  ];
  return withMirror(joined(parts.map((p) => tube(softened(cut(p)), put, thumb))));
}
