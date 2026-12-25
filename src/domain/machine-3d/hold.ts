// El agarre de una polea cuando alguien lo lleva: sigue a sus manos y siempre queda en línea con el cable.
import { type Quat, across, add, cross, mix3, scale, sub, turnBetween, unit } from '../figure-3d/space';
import { type At, type FromHook, type Grip, drawGrip, stackLift, tube } from './gear';
import type { Cable, Motion, Vec3 } from './types';

export type Hold = {
  grip: Grip;
  /** El punto medio entre las manos cuando el movimiento va en `k`: [al frente, altura, lado]. */
  center: (k: number) => Vec3;
  /** A qué distancia del medio va cada mano. Solo la cuerda la cambia al moverse. */
  half?: (k: number) => number;
  /** Hacia dónde va lo que se agarra, si no va de lado a lado. */
  along?: Vec3;
};

/** Del gancho a donde van las manos. */
const LENGTH: Record<Grip, number> = {
  cuerda: 0.25,
  barra: 0.07,
  'barra-v': 0.14,
  'barra-ancha': 0.115,
  triangulo: 0.15,
  manija: 0.17,
};

/** Lo que se mueve al jalar: el agarre y las placas. `first` es el número de su primer grupo. */
export function hold(
  at: At,
  { grip, center, half = () => 0.1, along = [0, 0, 1] }: Hold,
  exit: Vec3,
  top: number,
  first: number,
): { moving: Motion[]; cables: Cable[] } {
  const zero = at(0, 0, 0);
  const world = (v: Vec3) => sub(at(...v), zero);
  const rope = grip === 'cuerda';
  const pulled = (k: number) => {
    const c = center(k);
    const dir = unit(sub(c, exit));
    const far = rope ? Math.sqrt(LENGTH.cuerda ** 2 - half(k) ** 2) : LENGTH[grip];
    return { hook: add(c, dir, -far), dir, side: across(along, dir), c };
  };
  /** Un grupo que sale del gancho hacia `dir`. */
  const hung = (pieces: Motion['pieces'], dir: (k: number) => Vec3): Motion => {
    const pivot = at(...pulled(0).hook);
    const pair = (k: number): [Vec3, Vec3] => [world(dir(k)), world(pulled(k).side)];
    const path = (k: number) => sub(at(...pulled(k).hook), pivot);
    return { pieces, travel: path(1), path, spin: { pivot, to: (k): Quat => turnBetween(pair(0), pair(k)) } };
  };

  const start = pulled(0);
  const p: FromHook = (d, side = 0, off = 0) =>
    at(...add(add(add(start.hook, start.dir, d), start.side, side), cross(start.side, start.dir), off));
  const strands = rope
    ? ([1, -1] as const).map((k) => {
        const dir = (t: number) => {
          const { hook, side, c } = pulled(t);
          return unit(sub(add(c, side, half(t) * k), hook));
        };
        const q = (d: number) => at(...add(start.hook, dir(0), d));
        const knob = tube(q(0.285), q(0.335), 0.058, 'accent', 'agarre');
        return hung([tube(q(0.02), q(0.3), 0.032, 'pad', 'agarre'), knob], dir);
      })
    : [];
  const pieces = rope ? [tube(p(-0.03), p(0.04), 0.03, 'steel', 'agarre')] : drawGrip(grip, p);
  const main = first + strands.length;
  const length = (k: number) => Math.hypot(...sub(pulled(k).hook, exit));
  const rise = (k: number) => Math.max(0, length(k) - length(0));
  const stack = stackLift(at, rise(1), top, main + 1);
  return {
    moving: [...strands, hung(pieces, (k) => pulled(k).dir), { ...stack.motion, path: (k) => [0, rise(k), 0] }],
    cables: [{ from: { at: at(...exit) }, to: { at: at(...start.hook), moves: main } }, stack.cable],
  };
}

/** Un brazo que se abre en arco: la dirección que va de `from` a `to`. */
export const sweep = (from: Vec3, to: Vec3, k: number, far: number): Vec3 =>
  scale(unit(mix3(unit(from), unit(to), k)), far);
