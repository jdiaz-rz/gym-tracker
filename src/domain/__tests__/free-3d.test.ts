import { workedBy } from '@/db/catalog-seed';

import { FREE_MODELS } from '../free-3d';
import { FOREARM, UPPER_ARM, jointIndex, placed, solve } from '../figure-3d/rig';
import { personSkin } from '../figure-3d/skin';
import { length, sub } from '../figure-3d/space';
import type { Vec3 } from '../machine-3d/types';

const IDS = Object.keys(FREE_MODELS);
const STEPS = [0, 0.25, 0.5, 0.75, 1];
const poseOf = (id: string, k: number) => FREE_MODELS[id].person!.pose(k);

describe('persona de los ejercicios libres', () => {
  it.each(IDS)('%s: las manos llegan a lo que agarran, sin estirar los huesos', (id) => {
    for (const k of STEPS) {
      const pose = poseOf(id, k);
      const { at, grips } = solve(pose);
      expect(length(sub(grips[0].at, pose.arm.grip))).toBeLessThan(0.004);
      for (const right of [false, true]) {
        const [shoulder, elbow] = [at[jointIndex('hombro', right)], at[jointIndex('codo', right)]];
        expect(length(sub(elbow, shoulder))).toBeCloseTo(UPPER_ARM, 4);
        expect(length(sub(grips[right ? 1 : 0].at, elbow))).toBeCloseTo(FOREARM, 4);
      }
    }
  });

  it.each(IDS)('%s: los pies llegan a su sitio y ningún punto del cuerpo atraviesa el piso', (id) => {
    const { points, joints, weights } = personSkin();
    for (const k of [0, 1]) {
      const pose = poseOf(id, k);
      const frame = solve(pose);
      expect(length(sub(frame.at[jointIndex('tobillo')], pose.leg.ankle))).toBeLessThan(0.004);
      let lowest = Infinity;
      for (let i = 0; i < joints.length; i++) {
        const p: Vec3 = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]];
        lowest = Math.min(lowest, placed(frame, p, joints[i], weights[i])[1]);
      }
      expect(lowest).toBeGreaterThan(-0.005);
    }
  });

  it.each(IDS)('%s: sale de una variante de fábrica con sus músculos y algún consejo de postura', (id) => {
    expect(workedBy(id)).not.toBeNull();
    expect(Object.keys(FREE_MODELS[id].person!.cues).length).toBeGreaterThan(1);
  });

  it('de pie y sin moverse, cada punto queda donde se dibujó', () => {
    const { points, joints, weights } = personSkin();
    const frame = solve({
      hips: [0, 0.9, 0],
      lean: 0,
      arm: { grip: [-0.015, 0.836, 0.333], elbow: [1, 0, 0], thumb: [-1, 0, 0] },
      leg: { ankle: [0, 0.085, 0.111], knee: [-1, 0, 0], toes: [-1, 0, 0] },
    });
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
});
