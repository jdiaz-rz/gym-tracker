// Máquinas en las que se mira hacia las placas. Se arman como las demás (el frente hacia -x) y aquí se voltean, para
// que la persona, que siempre mira hacia -x, quede de frente a la torre.
import type { At } from './gear';
import type { Cable, CableEnd, Machine3D, Motion, Person, Piece, Vec3 } from './types';

const flip = ([x, y, z]: Vec3): Vec3 => [-x, y, z];

function flipPiece(p: Piece): Piece {
  if (p.kind === 'tube') return { ...p, from: flip(p.from), to: flip(p.to) };
  return p.kind === 'block' ? { ...p, at: flip(p.at), tilt: -(p.tilt ?? 0) } : { ...p, at: flip(p.at) };
}

const flipMotion = ({ pieces, travel, path, turn, spin }: Motion): Motion => ({
  pieces: pieces.map(flipPiece),
  travel: flip(travel),
  path: path && ((k) => flip(path(k))),
  turn: turn && { ...turn, pivot: flip(turn.pivot), angle: turn.axis === 'x' ? turn.angle : -turn.angle },
  spin: spin && {
    pivot: flip(spin.pivot),
    to: (k) => {
      const [x, y, z, w] = spin.to(k);
      return [x, -y, -z, w];
    },
  },
});

const flipEnd = (end: CableEnd): CableEnd => ({ ...end, at: flip(end.at) });
const flipCable = ({ from, to }: Cable): Cable => ({ from: flipEnd(from), to: flipEnd(to) });

/** La máquina volteada con su persona; `at` y lo que se mueve ya van volteados. Se ve desde atrás. */
export function towardStack(machine: Machine3D, at: At, person: (moving: Motion[], at: At) => Person): Machine3D {
  const moving = machine.moving.map(flipMotion);
  return {
    ...machine,
    fixed: machine.fixed.map(flipPiece),
    moving,
    cables: machine.cables?.map(flipCable),
    center: flip(machine.center),
    yaw: machine.yaw ?? 0.65,
    person: person(moving, (f, y, s = 0) => flip(at(f, y, s))),
  };
}
