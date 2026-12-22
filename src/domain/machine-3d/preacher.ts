// Curl predicador en máquina: los brazos van sobre un cojín inclinado y la palanca gira a la altura del codo.
import { adjustableSeat, beam, facing, tube } from './gear';
import { lever } from './lever';
import type { Machine3D } from './types';

const at = facing(0.4, -1);

const work = lever({
  at,
  joint: [0.8, 0.84],
  from: -43,
  to: 84,
  reach: 0.31,
  tip: 'manijas',
  brace: [-0.1, -0.12],
});

export const preacherCurl: Machine3D = {
  ...work,
  fixed: [
    ...work.fixed,
    beam(at(-0.45, 0.04), at(1.02, 0.04), 0.08),
    beam(at(1, 0.04, -0.32), at(1, 0.04, 0.32), 0.08),
    // Cojín donde se apoyan los brazos, que sube y baja por su poste.
    beam(at(0.61, 0.05), at(0.61, 0.62), 0.08),
    beam(at(0.61, 0.6), at(0.61, 0.88), 0.055, 'steel', 'soporte'),
    tube(at(0.61, 0.57, 0.04), at(0.61, 0.57, 0.1), 0.028, 'steel', 'soporte'),
    tube(at(0.61, 0.57, 0.09), at(0.61, 0.57, 0.13), 0.05, 'accent', 'soporte'),
    beam(at(0.61, 0.72), at(0.7, 0.72), 0.05),
    {
      kind: 'block',
      at: at(0.594, 0.916),
      size: [0.46, 0.08, 0.46],
      tilt: 0.72,
      round: 0.035,
      finish: 'pad',
      part: 'soporte',
    },
    ...adjustableSeat(at, 0.3),
  ],
  parts: ['soporte', 'manijas', 'eje', 'asiento', 'placas', 'pasador'],
  tips: { manijas: 'manijas-curl', eje: 'eje-codo', asiento: 'asiento-axilas' },
  center: [0, 0.74, 0],
  radius: 1.18,
};
