// La persona de los ejercicios libres: un esqueleto de 14 articulaciones. Cada ejercicio dice dónde van la cadera, las
// manos y los pies, y de ahí se calculan codos y rodillas. Mira hacia -x (el frente de las máquinas); su izquierda es +z.
import type { Vec3 } from '../machine-3d/types';
import type { Sex } from '../profile';
import {
  type Quat,
  across,
  add,
  cross,
  leaning,
  length,
  mix,
  scale,
  sub,
  times,
  turnBetween,
  turned,
  unit,
} from './space';

export const JOINTS = ['cintura', 'cuello', 'hombro', 'codo', 'muneca', 'cadera', 'rodilla', 'tobillo'] as const;
export type Joint = (typeof JOINTS)[number];

/** Dónde está cada articulación con la persona de pie y los brazos sueltos (el lado izquierdo). */
export const REST: Record<Joint, Vec3> = {
  cintura: [0, 1.06, 0],
  cuello: [0.005, 1.54, 0],
  hombro: [0, 1.435, 0.2],
  codo: [0, 1.115, 0.281],
  muneca: [-0.012, 0.89, 0.323],
  cadera: [0, 0.9, 0.1],
  rodilla: [0, 0.47, 0.107],
  tobillo: [0, 0.085, 0.111],
};
export type Build = Record<Joint, Vec3>;
/** Cuánto más adentro van los hombros, y con ellos los brazos, en el cuerpo de mujer. */
export const NARROWER = 0.046;
const inward = ([x, y, z]: Vec3): Vec3 => [x, y, z - NARROWER];
/** Las alturas y los largos son los mismos en los dos cuerpos: así las posturas y las máquinas sirven para ambos. */
export const BUILDS: Record<Sex, Build> = {
  hombre: REST,
  mujer: { ...REST, hombro: inward(REST.hombro), codo: inward(REST.codo), muneca: inward(REST.muneca) },
};
const HIPS: Vec3 = [0, 0.9, 0];
/** De la muñeca al centro de la mano cerrada, que es por donde pasa la barra. */
export const PALM = 0.055;

export const UPPER_ARM = length(sub(REST.codo, REST.hombro));
export const FOREARM = length(sub(REST.muneca, REST.codo)) + PALM;
export const THIGH = length(sub(REST.rodilla, REST.cadera));
export const SHIN = length(sub(REST.tobillo, REST.rodilla));

/** Todo se da para el lado izquierdo; el derecho es su reflejo, salvo que tenga lo suyo. */
export type Arm = {
  /** Centro de la mano. */
  grip: Vec3;
  /** Hacia dónde apunta el codo. */
  elbow: Vec3;
  /** Hacia dónde queda el pulgar, a lo largo de lo que se agarra. */
  thumb: Vec3;
  /** Mano abierta y apoyada: hacia dónde van los dedos. Entonces `grip` es la muñeca. */
  open?: Vec3;
};
export type Leg = {
  ankle: Vec3;
  /** Hacia dónde apunta la rodilla. */
  knee: Vec3;
  /** Hacia dónde apunta la punta del pie. */
  toes: Vec3;
  /** Hacia dónde mira el empeine; si no se dice, hacia arriba. */
  instep?: Vec3;
};

export type Pose = {
  /** El punto medio entre las dos caderas. */
  hips: Vec3;
  /** Cuánto se inclina hacia adelante la cadera, en radianes (acostado boca arriba es -90°). */
  lean: number;
  /** Lo que se dobla de más la espalda y la cabeza. */
  bend?: number;
  nod?: number;
  /** Cuánto suben los hombros hacia las orejas, en metros. */
  shrug?: number;
  /** Cuánto gira el torso sobre la cadera, en radianes: positivo hacia la izquierda. */
  twist?: number;
  arm: Arm;
  rightArm?: Arm;
  leg: Leg;
  rightLeg?: Leg;
};

/** Cómo queda la persona: por articulación, dónde está y el giro de lo que tiene antes y después. */
export type Frame = {
  build: Build;
  at: Vec3[];
  before: Quat[];
  after: Quat[];
  /** Por mano (izquierda y derecha): su centro, la dirección de lo que agarra y la del antebrazo. */
  grips: { at: Vec3; along: Vec3; forearm: Vec3 }[];
};

/** Lugar de una articulación en `Frame`: primero cintura y cuello, luego el lado izquierdo y el derecho. */
export const jointIndex = (joint: Joint, right = false): number => JOINTS.indexOf(joint) + (right ? 6 : 0);
export const JOINT_COUNT = 14;

const flip = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];

/** El giro del pecho; `nod` le suma lo que se inclina la cabeza. */
const chest = ({ lean, bend = 0, twist = 0 }: Omit<Pose, 'arm' | 'leg' | 'hips'>, nod = 0): Quat =>
  times(leaning(lean + bend + nod), [0, Math.sin(twist / 2), 0, Math.cos(twist / 2)]);

/** Un punto del cuerpo (como está de pie) cuando la cadera y la espalda van como en la pose. */
export function onTrunk(pose: Omit<Pose, 'arm' | 'leg'>, point: Vec3): Vec3 {
  const { hips, lean, shrug = 0 } = pose;
  const low = leaning(lean);
  const waist = add(hips, turned(low, sub(REST.cintura, HIPS)));
  return add(waist, turned(chest(pose), sub(add(point, [0, shrug, 0]), REST.cintura)));
}

/** Codo o rodilla entre dos puntos, con los dos huesos dados y apuntando hacia `pole`. */
function middle(from: Vec3, to: Vec3, first: number, second: number, pole: Vec3): Vec3 {
  const line = sub(to, from);
  const far = Math.min(length(line), (first + second) * 0.9995);
  const axis = unit(line);
  const along = (first * first - second * second + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, first * first - along * along));
  return add(add(from, axis, along), across(pole, axis), out);
}

/** Dónde quedan los huesos de un lado que se dobla, y el giro de cada uno. `pole`: hacia dónde apunta el doblez. */
function limb(
  rest: readonly [Vec3, Vec3, Vec3],
  restPole: Vec3,
  from: Vec3,
  to: Vec3,
  first: number,
  second: number,
  pole: Vec3,
) {
  const bendAt = middle(from, to, first, second, pole);
  const [a, b] = [unit(sub(bendAt, from)), unit(sub(to, bendAt))];
  // El mismo lado para los dos huesos: así no se retuercen entre sí.
  const [ra, rb] = [unit(sub(rest[1], rest[0])), unit(sub(rest[2], rest[1]))];
  const side = cross(a, across(pole, unit(sub(to, from))));
  const restSide = cross(ra, restPole);
  return {
    bendAt,
    end: add(bendAt, b, length(sub(rest[2], rest[1]))),
    upper: turnBetween([ra, restSide], [a, side]),
    lower: turnBetween([rb, restSide], [b, side]),
    axis: b,
  };
}

const FRONT: Vec3 = [-1, 0, 0];
const BACK: Vec3 = [1, 0, 0];

/** Si al brazo estirado le falta un poco para llegar, el hombro se adelanta lo que falta. */
function reaching(shoulder: Vec3, grip: Vec3, forearm: number): Vec3 {
  const line = sub(grip, shoulder);
  return add(shoulder, unit(line), Math.max(0, length(line) - (UPPER_ARM + forearm) * 0.9995));
}

/** Coloca cada articulación para una pose. */
export function solve(pose: Pose, build: Build = REST): Frame {
  const { hips, nod = 0 } = pose;
  const [low, high] = [leaning(pose.lean), chest(pose)];
  const frame: Frame = {
    build,
    at: [onTrunk(pose, add(REST.cintura, [0, -(pose.shrug ?? 0), 0])), onTrunk({ ...pose, shrug: 0 }, REST.cuello)],
    before: [low, high],
    after: [high, chest(pose, nod)],
    grips: [],
  };
  const put = (at: Vec3, before: Quat, after: Quat) => {
    frame.at.push(at);
    frame.before.push(before);
    frame.after.push(after);
  };
  for (const right of [false, true]) {
    const own = (v: Vec3) => (right ? flip(v) : v);
    const sideOf = (joint: Joint) => own(build[joint]);
    // El lado derecho con lo suyo ya viene en su sitio; si no, es el reflejo del izquierdo.
    const [arm, leg] = [(right && pose.rightArm) || pose.arm, (right && pose.rightLeg) || pose.leg];
    const armAt = right && !pose.rightArm ? flip : (v: Vec3) => v;
    const legAt = right && !pose.rightLeg ? flip : (v: Vec3) => v;

    const grip = armAt(arm.grip);
    const shoulder = reaching(onTrunk(pose, sideOf('hombro')), grip, arm.open ? FOREARM - PALM : FOREARM);
    const a = limb(
      [sideOf('hombro'), sideOf('codo'), sideOf('muneca')],
      BACK,
      shoulder,
      grip,
      UPPER_ARM,
      arm.open ? FOREARM - PALM : FOREARM,
      armAt(arm.elbow),
    );
    const fingers = arm.open ? unit(armAt(arm.open)) : a.axis;
    const thumb = across(armAt(arm.thumb), fingers);
    const restAxis = unit(sub(sideOf('muneca'), sideOf('codo')));
    const hand = turnBetween([restAxis, FRONT], [fingers, thumb]);
    put(shoulder, high, a.upper);
    put(a.bendAt, a.upper, a.lower);
    put(a.end, a.lower, hand);
    frame.grips.push({ at: add(a.end, a.axis, arm.open ? 0 : PALM), along: thumb, forearm: a.axis });

    const hip = add(hips, turned(low, sub(sideOf('cadera'), HIPS)));
    const l = limb(
      [sideOf('cadera'), sideOf('rodilla'), sideOf('tobillo')],
      FRONT,
      hip,
      legAt(leg.ankle),
      THIGH,
      SHIN,
      legAt(leg.knee),
    );
    put(hip, low, l.upper);
    put(l.bendAt, l.upper, l.lower);
    // El pie va derecho sobre su suela: la punta manda y lo demás se acomoda.
    const toes = unit(legAt(leg.toes));
    const flat = across(leg.instep ? legAt(leg.instep) : [0, 1, 0], toes);
    put(l.end, l.lower, turnBetween([FRONT, [0, 1, 0]], [toes, flat]));
  }
  return frame;
}

/** Dónde queda la mano si el brazo va hacia `dir` y el codo se dobla `angle` radianes hacia el lado contrario de `elbow`. */
export function reach(shoulder: Vec3, dir: Vec3, angle: number, elbow: Vec3): Vec3 {
  const axis = unit(dir);
  const inner = scale(across(elbow, axis), -1);
  const fore = add(scale(axis, Math.cos(angle)), inner, Math.sin(angle));
  return add(add(shoulder, axis, UPPER_ARM), fore, FOREARM);
}

const slerpWeight = (q: Quat, r: Quat, k: number): Quat => {
  const same = q[0] * r[0] + q[1] * r[1] + q[2] * r[2] + q[3] * r[3] < 0 ? -1 : 1;
  const m = [0, 1, 2, 3].map((i) => mix(q[i], r[i] * same, k));
  const n = Math.hypot(...m);
  return [m[0] / n, m[1] / n, m[2] / n, m[3] / n];
};

/** Dónde queda un punto del cuerpo: gira alrededor de su articulación, `weight` entre lo de antes (0) y lo de después (1).
 * El dibujo hace esta misma cuenta en la tarjeta de video. */
export function placed({ at, before, after, build }: Frame, point: Vec3, index: number, weight: number): Vec3 {
  return add(at[index], turned(slerpWeight(before[index], after[index], weight), sub(point, restAt(index, build))));
}

/** Dónde está de pie la articulación de un lugar de `Frame`. */
export function restAt(index: number, build: Build = REST): Vec3 {
  const right = index >= JOINTS.length;
  const p = build[JOINTS[right ? index - 6 : index]];
  return right ? flip(p) : p;
}
