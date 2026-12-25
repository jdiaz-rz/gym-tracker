// Máquinas de cable en las que se trabaja sentado: jalón al pecho y remo.
import { mix } from '../figure-3d/space';
import { type Grip, STACK, beam, facing, hitch, tower, tube, wheel } from './gear';
import { hold } from './hold';
import { SEAT_GAP, handle, onPlate, riding } from './rider';
import { towardStack } from './toward';
import { type Machine3D, type Motion, type Person, type Vec3, both } from './types';

function pulldown(grip: Grip): Machine3D {
  // Se mira hacia las placas.
  const at = facing(-0.45, 1);
  const top = 2.2;
  /** Rueda de adelante, justo encima de quien se sienta. */
  const front = 0.72;
  const { moving, cables } = hitch(
    at,
    { grip, start: [front + 0.02, 1.78, 0], end: [front + 0.08, 1.15, 0] },
    [front, 2.07, 0],
    top,
    0,
  );
  return {
    fixed: [
      ...tower(at, top),
      beam(at(-0.45, 0.04), at(1.1, 0.04), 0.08),
      beam(at(1.08, 0.04, -0.3), at(1.08, 0.04, 0.3), 0.08),
      // Brazo de arriba con sus ruedas.
      beam(at(-0.45, top), at(front + 0.1, top), 0.08),
      ...both((k) => beam(at(front, top, 0.03 * k), at(front, 2.05, 0.03 * k), 0.02)),
      wheel(at, front, 2.07, 0.12),
      // Poste del rodillo que sujeta las piernas.
      beam(at(0.5, 0.05), at(0.5, 0.52), 0.08),
      beam(at(0.5, 0.4), at(0.5, 0.72), 0.055, 'steel', 'rodillo'),
      tube(at(0.5, 0.46, 0.04), at(0.5, 0.46, 0.1), 0.028, 'steel', 'rodillo'),
      tube(at(0.5, 0.46, 0.09), at(0.5, 0.46, 0.13), 0.05, 'accent', 'rodillo'),
      tube(at(0.56, 0.7, -0.3), at(0.56, 0.7, 0.3), 0.03, 'steel', 'rodillo'),
      beam(at(0.48, 0.7), at(0.58, 0.7), 0.045, 'steel', 'rodillo'),
      ...both((k) => tube(at(0.56, 0.7, 0.07 * k), at(0.56, 0.7, 0.29 * k), 0.13, 'pad', 'rodillo')),
      // Asiento.
      beam(at(0.9, 0.05), at(0.9, 0.42), 0.08),
      { kind: 'block', at: at(0.88, 0.46), size: [0.36, 0.08, 0.36], round: 0.035, finish: 'pad', part: 'asiento' },
    ],
    moving,
    person: puller(moving[0], at(0.93, 0.5 + SEAT_GAP), grip === 'triangulo'),
    cables: [...cables, { from: { at: at(STACK, 2.15) }, to: { at: at(front, 2.13) } }],
    parts: ['agarre', 'rodillo', 'asiento', 'placas', 'pasador'],
    tips: { rodillo: 'rodillo-muslos' },
    // Desde atrás: ahí se ve la espalda.
    yaw: 0.65,
    center: [-0.1, 1.1, 0],
    radius: 1.47,
  };
}

/** Sentado con los muslos bajo el rodillo; al jalar se echa apenas hacia atrás. */
function puller(grip: Motion, hips: Vec3, facingPalms: boolean): Person {
  const hand = riding(grip, handle(grip, 'agarre'));
  return {
    pose: (k) => {
      const body = { hips, lean: mix(-0.02, -0.2, k), shrug: mix(0.05, 0, k) };
      return {
        ...body,
        leg: { ankle: [hips[0] - 0.4, 0.085, 0.15], knee: [-0.6, 1, 0.05], toes: [-1, 0, 0.15] },
        arm: {
          grip: hand(k),
          elbow: facingPalms ? [0.5, -1, 0.4] : [0.15, -1, 0.5],
          thumb: facingPalms ? [1, 0, 0] : [0, 0, -1],
        },
      };
    },
    held: [],
    cues: {
      ...(facingPalms ? {} : { manos: 'manos-dominada' }),
      codos: 'codos-costilla-abajo',
      espalda: 'pecho-arriba',
      hombros: 'hombros-abajo',
    },
  };
}

function row(grip: Grip): Machine3D {
  const at = facing(0.75, -1);
  const top = 1.75;
  /** Rueda de abajo, por donde sale el cable. */
  const low = 0.56;
  const half = grip === 'triangulo' ? 0.06 : 0.52;
  const pulled = (k: number): Vec3 => [mix(0.66, 0.99, k), mix(0.8, 0.85, k), 0];
  const { moving, cables } = hold(at, { grip, center: pulled }, [0.12, low, 0], top, 0);
  const machine: Machine3D = {
    fixed: [
      ...tower(at, top),
      beam(at(-0.45, 0.04), at(1.78, 0.04), 0.08),
      beam(at(1.76, 0.04, -0.28), at(1.76, 0.04, 0.28), 0.08),
      beam(at(-0.45, top), at(-0.12, top), 0.07),
      wheel(at, -0.17, top - 0.1),
      // Poste corto que sostiene la rueda de abajo.
      beam(at(0.02, 0.05), at(0.02, 0.62), 0.07),
      ...both((k) => beam(at(0.04, low, 0.03 * k), at(0.14, low, 0.03 * k), 0.02)),
      wheel(at, 0.12, low, 0.12),
      wheel(at, -0.12, 0.45),
      // Apoyapiés, uno a cada lado del cable.
      beam(at(0.34, 0.24, -0.28), at(0.34, 0.24, 0.28), 0.05, 'frame', 'apoyapies'),
      beam(at(0.34, 0.05), at(0.34, 0.24), 0.07),
      ...both((k) => ({
        kind: 'block',
        at: at(0.38, 0.35, 0.2 * k),
        size: [0.03, 0.32, 0.15],
        tilt: -0.35,
        round: 0.012,
        finish: 'rubber',
        part: 'apoyapies',
      })),
      // Banco.
      beam(at(0.88, 0.05), at(0.88, 0.36), 0.07),
      beam(at(1.6, 0.05), at(1.6, 0.36), 0.07),
      beam(at(0.8, 0.36), at(1.68, 0.36), 0.06),
      { kind: 'block', at: at(1.24, 0.43), size: [0.95, 0.08, 0.32], round: 0.035, finish: 'pad', part: 'asiento' },
    ],
    moving,
    cables: [
      ...cables,
      { from: { at: at(STACK, top - 0.05) }, to: { at: at(-0.17, top - 0.05) } },
      { from: { at: at(-0.12, top - 0.1) }, to: { at: at(-0.17, 0.45) } },
      { from: { at: at(-0.12, 0.4) }, to: { at: at(0.12, 0.5) } },
    ],
    parts: ['agarre', 'apoyapies', 'asiento', 'placas', 'pasador'],
    center: [0.1, 0.82, 0],
    radius: 1.4,
  };
  return towardStack(machine, at, (_, p) => ({
    pose: (k) => {
      const [x, y] = p(...pulled(k));
      return {
        hips: p(1.17, 0.47 + SEAT_GAP),
        lean: mix(0.22, -0.06, k),
        nod: mix(-0.15, 0, k),
        leg: onPlate(p(0.4, 0.33, 0.17), Math.PI / 2 - 0.35, [-0.3, 1, 0.1]),
        arm: {
          grip: [x, y, half],
          elbow: half < 0.2 ? [1, -0.5, 0.3] : [0.8, -0.2, 0.8],
          thumb: half < 0.2 ? [0, 1, 0] : [0, 0, -1],
        },
      };
    },
    held: [],
    cues: { espalda: 'pecho-arriba', codos: half < 0.2 ? 'codos-remo' : 'codos-atras', rodillas: 'rodillas-suaves' },
  }));
}

export const SEATED_MODELS: Record<string, Machine3D> = {
  'jalon-pecho.ancho': pulldown('barra-ancha'),
  'jalon-pecho.neutro': pulldown('triangulo'),
  'remo-sentado-polea.v': row('triangulo'),
  'remo-sentado-polea.ancho': row('barra-ancha'),
};
