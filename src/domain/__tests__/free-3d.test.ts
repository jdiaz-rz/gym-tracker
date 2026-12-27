import { workedBy } from '@/db/catalog-seed';

import { FREE_MODELS } from '../free-3d';
import { BUILDS, FOREARM, NARROWER, UPPER_ARM, jointIndex, onTrunk, placed, solve } from '../figure-3d/rig';
import { personSkin } from '../figure-3d/skin';
import { length, sub } from '../figure-3d/space';
import { type Vec3, placedIn } from '../machine-3d/types';
import type { Sex } from '../profile';

const IDS = Object.keys(FREE_MODELS);
const SEXES: Sex[] = ['hombre', 'mujer'];
const IDS_BY_SEX = IDS.flatMap((id) => SEXES.map((sex) => [id, sex] as const));
const STEPS = [0, 0.25, 0.5, 0.75, 1];
const poseOf = (id: string, k: number) => FREE_MODELS[id].person!.pose(k);

describe('persona de los ejercicios libres', () => {
  it.each(IDS_BY_SEX)('%s, %s: las manos llegan a lo que agarran, sin estirar los huesos', (id, sex) => {
    for (const k of STEPS) {
      const pose = poseOf(id, k);
      const { at, grips } = solve(pose, BUILDS[sex]);
      for (const right of [false, true]) {
        const arm = (right && pose.rightArm) || pose.arm;
        const [x, y, z] = arm.grip;
        const wanted: Vec3 = right && !pose.rightArm ? [x, y, -z] : [x, y, z];
        const [shoulder, elbow] = [at[jointIndex('hombro', right)], at[jointIndex('codo', right)]];
        const grip = grips[right ? 1 : 0].at;
        expect([k, right, length(sub(grip, wanted)) < 0.006]).toEqual([k, right, true]);
        expect(length(sub(elbow, shoulder))).toBeCloseTo(UPPER_ARM, 4);
        if (!arm.open) expect(length(sub(grip, elbow))).toBeCloseTo(FOREARM, 4);
      }
    }
  });

  it.each(IDS_BY_SEX)('%s, %s: los pies llegan a su sitio y nada atraviesa el piso', (id, sex) => {
    const person = FREE_MODELS[id].person!;
    const { points, joints, weights, muscles } = personSkin(person.openHands ? 'open' : 'fist', sex);
    for (const k of [0, 0.5, 1]) {
      const pose = poseOf(id, k);
      const frame = solve(pose, BUILDS[sex]);
      const right = pose.rightLeg?.ankle;
      expect(length(sub(frame.at[jointIndex('tobillo')], pose.leg.ankle))).toBeLessThan(0.006);
      if (right) expect(length(sub(frame.at[jointIndex('tobillo', true)], right))).toBeLessThan(0.006);
      let lowest = Infinity;
      for (let i = 0; i < joints.length; i += 3) {
        // El pelo suelto sí se aplasta contra el piso al acostarse.
        if (muscles[i] === 'pelo') continue;
        const p: Vec3 = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
        lowest = Math.min(lowest, placedIn(person, placed(frame, p, joints[i], weights[i]))[1]);
      }
      // Los discos de una barra tampoco se entierran.
      for (const { pieces, by, aim } of person.held) {
        const y = by === 'right' ? frame.grips[1].at[1] : frame.grips[0].at[1];
        for (const p of pieces) if (p.kind === 'disc' && !aim) lowest = Math.min(lowest, y + p.at[1] - p.radius);
      }
      expect(lowest).toBeGreaterThan(-0.012);
    }
  });

  it.each(IDS)('%s: sale de una variante de fábrica con sus músculos y algún consejo de postura', (id) => {
    expect(workedBy(id)).not.toBeNull();
    expect(Object.keys(FREE_MODELS[id].person!.cues).length).toBeGreaterThan(1);
  });

  it.each(SEXES)('%s: de pie y sin moverse, cada punto queda donde se dibujó', (sex) => {
    const { points, joints, weights } = personSkin('fist', sex);
    const side = 0.333 - (sex === 'mujer' ? NARROWER : 0);
    const frame = solve(
      {
        hips: [0, 0.9, 0],
        lean: 0,
        arm: { grip: [-0.015, 0.836, side], elbow: [1, 0, 0], thumb: [-1, 0, 0] },
        leg: { ankle: [0, 0.085, 0.111], knee: [-1, 0, 0], toes: [-1, 0, 0] },
      },
      BUILDS[sex],
    );
    for (let i = 0; i < joints.length; i += 97) {
      const p: Vec3 = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
      expect(length(sub(placed(frame, p, joints[i], weights[i]), p))).toBeLessThan(0.02);
    }
  });

  it('press de banca: la barra baja derecha hasta el pecho', () => {
    const [up, down] = [0, 1].map((k) => solve(poseOf('press-banca.barra', k)).grips[0].at);
    expect(up[1] - down[1]).toBeGreaterThan(0.35);
    expect(down[2]).toBeCloseTo(up[2], 3);
  });

  it('sentadilla: baja la cadera y la barra no se va de la mitad del pie', () => {
    const at = STEPS.map((k) => solve(poseOf('sentadilla.barra', k)));
    const bars = at.map((f) => f.grips[0].at[0]);
    expect(Math.max(...bars) - Math.min(...bars)).toBeLessThan(0.005);
    const [hip, knee] = [at[4].at[jointIndex('cadera')], at[4].at[jointIndex('rodilla')]];
    expect(hip[1]).toBeLessThan(knee[1] + 0.02);
  });

  it('curl: sube la mano y el codo casi no se mueve', () => {
    const [a, b] = [0, 1].map((k) => solve(poseOf('curl-mancuernas.de-pie', k)));
    expect(b.grips[0].at[1] - a.grips[0].at[1]).toBeGreaterThan(0.35);
    expect(length(sub(b.at[jointIndex('codo')], a.at[jointIndex('codo')]))).toBeLessThan(0.07);
  });

  it.each([
    ['peso-muerto.barra', 0],
    ['peso-muerto-sumo.barra', 0],
  ])('%s: empieza con los discos en el piso y termina de pie', (id, start) => {
    const [low, up] = [start, 1].map((k) => solve(poseOf(id, k)));
    expect(low.grips[0].at[1]).toBeGreaterThan(0.21);
    expect(low.grips[0].at[1]).toBeLessThan(0.27);
    expect(poseOf(id, 1).lean).toBeCloseTo(0);
    expect(up.grips[0].at[1]).toBeGreaterThan(0.7);
  });

  it('dominadas: la barbilla pasa la barra', () => {
    const pose = poseOf('dominadas.corporal', 1);
    expect(onTrunk(pose, [-0.08, 1.6, 0])[1]).toBeGreaterThan(pose.arm.grip[1]);
  });

  it('las mancuernas dicen si van dos, una con las dos manos o una por lado', () => {
    const tip = (id: string) => FREE_MODELS[id].tips?.mancuernas;
    expect(tip('press-banca.mancuernas')).toBe('mancuernas-par');
    expect(tip('sentadilla.goblet')).toBe('mancuerna-dos-manos');
    expect(tip('remo-mancuerna.mancuerna')).toBe('mancuerna-un-lado');
    expect(tip('press-banca.barra')).toBeUndefined();
  });
});
