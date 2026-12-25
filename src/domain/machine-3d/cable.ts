// Polea de una columna y cruce de poleas. Es la misma columna siempre: cambian la altura de la polea,
// el agarre y hacia dónde se jala, según el ejercicio.
import { type At, STACK, beam, facing, tower, tube, wheel } from './gear';
import { solve } from '../figure-3d/rig';
import * as people from './cable-people';
import type { Puller } from './cable-people';
import { hold } from './hold';
import { type Machine3D, type PartTip, type Piece, type Vec3, both } from './types';

const TOP = 2.2;
const POST = 0.12;
/** Distancia de la rueda de la polea a la columna. */
const WHEEL = 0.24;

/** Altura exacta de la polea en metros. */
type Pulley = { tip: PartTip; height: number };

/** Una columna completa con su agarre. `first` es el número que tendrá su primer grupo móvil. */
function column({ height: h }: Pulley, puller: Puller, dir: 1 | -1, first: number) {
  const { away, aside = 0, turn } = puller;
  const base = facing(-away * dir, dir);
  const at: At = (f, y, side = 0) => base(f, y, side + aside);
  /** De donde está la persona a la columna: [al frente, altura, lado]. */
  const seen = ([x, y, z]: Vec3): Vec3 => {
    const across = x * Math.cos(turn) + z * Math.sin(turn);
    return [across * dir + away, y, z * Math.cos(turn) - x * Math.sin(turn) - aside];
  };
  // La columna de la derecha de la persona va con la otra mano, que es el reflejo.
  const hand = (k: number): Vec3 => {
    const [x, y, z] = puller.hand(k);
    return seen([x, y, dir === 1 ? -z : z]);
  };
  /** El puño izquierdo, con el lado hacia afuera; el derecho es su reflejo. */
  const fist = (k: number) => {
    const { along: thumb, forearm } = solve(puller.person.pose(k)).grips[0];
    const flat = ([x, y, z]: Vec3): Vec3 => [x * Math.cos(turn) * dir, y, z];
    return { thumb: flat(thumb), forearm: flat(forearm) };
  };
  const along = puller.along && seen(puller.along).map((v, i) => v - seen([0, 0, 0])[i]);
  const fixed: Piece[] = [
    ...tower(at, TOP),
    beam(at(-0.45, 0.04), at(0.3, 0.04), 0.08),
    beam(at(0.28, 0.04, -0.36), at(0.28, 0.04, 0.36), 0.08),
    beam(at(-0.45, TOP), at(POST + 0.04, TOP), 0.07),
    wheel(at, 0.03, 2.1),
    // Poste con agujeros por donde sube y baja la polea.
    beam(at(POST, 0.05), at(POST, TOP), 0.075, 'steel'),
    ...Array.from({ length: 12 }, (_, i) =>
      tube(at(POST, 0.3 + i * 0.15, -0.039), at(POST, 0.3 + i * 0.15, 0.039), 0.026, 'rubber'),
    ),
    // Carro de la polea con su seguro.
    beam(at(POST, h - 0.1), at(POST, h + 0.1), 0.115, 'frame', 'altura'),
    ...both((k) => beam(at(POST + 0.03, h, 0.03 * k), at(WHEEL + 0.02, h, 0.03 * k), 0.02, 'frame', 'altura')),
    wheel(at, WHEEL, h, 0.12, 'altura'),
    tube(at(POST, h, 0.05), at(POST, h, 0.12), 0.03, 'steel', 'altura'),
    tube(at(POST, h, 0.11), at(POST, h, 0.15), 0.055, 'accent', 'altura'),
  ];
  const { moving, cables } = hold(
    at,
    {
      grip: puller.grip,
      center: hand,
      half: puller.half,
      along: along && [along[0], along[1], along[2]],
      fist: puller.grip === 'cuerda' ? fist : undefined,
    },
    [WHEEL, h, 0],
    TOP,
    first,
  );
  return {
    fixed,
    moving,
    cables: [
      ...cables,
      { from: { at: at(STACK, 2.15) }, to: { at: at(0.03, 2.15) } },
      { from: { at: at(0.06, 2.1) }, to: { at: at(0.06, h) } },
    ],
  };
}

const PARTS_OF_CABLE: Machine3D['parts'] = ['altura', 'agarre', 'placas', 'pasador'];

function single(pulley: Pulley, puller: Puller): Machine3D {
  const { away, ahead = 0.35, yaw, person, turn } = puller;
  return {
    ...column(pulley, puller, -1, 0),
    person: { ...person, turn },
    yaw,
    parts: PARTS_OF_CABLE,
    tips: { altura: pulley.tip },
    // Entre la espalda de la torre y lo más lejos que llega la persona.
    center: [(away + 0.45 - ahead) / 2, 1.1, 0],
    radius: 1.5,
  };
}

/** Dos columnas enfrentadas, unidas por arriba, con la persona en la mitad. */
function crossover(pulley: Pulley, puller: Puller): Machine3D {
  const left = column(pulley, puller, -1, 0);
  const right = column(pulley, puller, 1, left.moving.length);
  const { aside = 0, away } = puller;
  return {
    fixed: [...left.fixed, ...right.fixed, beam([POST - away, TOP, aside], [away - POST, TOP, aside], 0.07)],
    moving: [...left.moving, ...right.moving],
    cables: [...left.cables, ...right.cables],
    person: { ...puller.person, turn: puller.turn },
    yaw: puller.yaw,
    parts: PARTS_OF_CABLE,
    tips: { altura: pulley.tip },
    center: [0, 1.05, 0],
    radius: 1.95,
  };
}

const HIGH: Pulley = { tip: 'polea-alta', height: 1.95 };
const LOW: Pulley = { tip: 'polea-baja', height: 0.3 };
const middle = (height: number): Pulley => ({ tip: 'polea-media', height });

export const CABLE_MODELS: Record<string, Machine3D> = {
  'extension-triceps-polea.cuerda': single(HIGH, people.pushdown('cuerda')),
  'extension-triceps-polea.barra-recta': single(HIGH, people.pushdown('barra')),
  'extension-triceps-polea.barra-v': single(HIGH, people.pushdown('barra-v')),
  'patada-burro-sobre-cabeza.polea': single(HIGH, people.leaningExtension),
  'extension-sobre-cabeza.polea': single(LOW, people.overheadExtension),
  'patada-triceps.polea': single(LOW, people.kickback),
  'curl-martillo.polea': single(LOW, people.hammerCurl),
  'curl-polea.polea': single(LOW, people.curl),
  'pull-over.polea': single(HIGH, people.pullOver),
  'elevaciones-laterales.polea': single(LOW, people.lateralRaise),
  'elevaciones-frontales.polea': single(LOW, people.frontRaise),
  'face-pull.polea': single(middle(1.55), people.facePull),
  'pajaros.polea': single(middle(1.35), people.rearFly),
  'curl-abdomen.polea': single(HIGH, people.crunch),
  'lenador-polea.polea': single(HIGH, people.woodchop),
  'cruce-polea.alta': crossover(HIGH, people.highCross),
  'cruce-polea.baja': crossover(LOW, people.lowCross),
  'aperturas.polea': crossover(middle(1.35), people.fly),
};
