/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// La persona de los ejercicios libres: su cuerpo, que se dobla en la tarjeta de video, y lo que lleva en las manos.
import { type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  Vector3,
  Vector4,
} from 'three';

import type { Muscle } from '@/domain/anatomy';
import { BUILDS, type Build, JOINT_COUNT, restAt, solve } from '@/domain/figure-3d/rig';
import { type Skin, type Zone, personSkin } from '@/domain/figure-3d/skin';
import { mix3, sub } from '@/domain/figure-3d/space';
import type { Person, Vec3 } from '@/domain/machine-3d';
import type { Sex } from '@/domain/profile';
import { useSafeFrame } from '@/ui/scene-parts';

/** Los músculos que trabaja un ejercicio. */
export type Worked = { main: Muscle; helpers: Muscle[] };

const TONES = {
  main: '#D03A36',
  helper: '#8A4A48',
  other: '#777A82',
  piel: '#8B8E96',
  base: '#35363B',
  pelo: '#54565E',
};
const HIGHLIGHT = '#F0503F';
/** Qué tan oscuro queda el surco entre músculos (1 = igual que el resto). */
const GROOVE = 0.6;

const bodyShader = `
attribute float joint;
attribute float follows;
uniform vec3 restAt[${JOINT_COUNT}];
uniform vec3 nowAt[${JOINT_COUNT}];
uniform vec4 turnBefore[${JOINT_COUNT}];
uniform vec4 turnAfter[${JOINT_COUNT}];
vec3 spin(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;

const zero3 = () => Array.from({ length: JOINT_COUNT }, () => new Vector3());
const zero4 = () => Array.from({ length: JOINT_COUNT }, () => new Vector4());

/** Qué tanto se ve la persona cuando se señala una parte que ella tapa. */
const GHOST = 0.2;

/** Materiales comunes con el doblez agregado: es la misma cuenta de `placed` en `figure-3d/rig.ts`. */
function bodyMaterials(build: Build) {
  const uniforms = {
    restAt: { value: zero3().map((v, i) => v.set(...restAt(i, build))) },
    nowAt: { value: zero3() },
    turnBefore: { value: zero4() },
    turnAfter: { value: zero4() },
  };
  const bends = (shader: { uniforms: object; vertexShader: string }) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${bodyShader}`)
      .replace(
        '#include <beginnormal_vertex>',
        `int j = int(joint + 0.5);
        vec4 turn = normalize(mix(turnBefore[j], turnAfter[j], follows));
        vec3 objectNormal = spin(turn, normal);`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = nowAt[j] + spin(turn, position - restAt[j]);');
  };
  const look = { vertexColors: true, metalness: 0.05, roughness: 0.62 };
  const made = (more: MeshStandardMaterialParameters) => {
    const material = new MeshStandardMaterial({ ...look, ...more });
    material.onBeforeCompile = bends;
    return material;
  };
  return {
    solid: made({}),
    ghost: made({ transparent: true, opacity: GHOST }),
    // Va antes que la transparente y no se ve: así solo se nota la piel de afuera, no lo que hay debajo.
    mask: made({ transparent: true, colorWrite: false }),
    uniforms,
  };
}

function paint(skin: Skin, worked: Worked | null, zone: Zone | null, calm: boolean): number[] {
  const color = new Color();
  const cache = new Map<string, readonly [number, number, number]>();
  const rgb = (hex: string) => {
    const known = cache.get(hex);
    if (known) return known;
    color.set(hex);
    const made = [color.r, color.g, color.b] as const;
    cache.set(hex, made);
    return made;
  };
  const toneOf = (muscle: Skin['muscles'][number]) => {
    if (muscle === 'base' || muscle === 'piel' || muscle === 'pelo') return TONES[muscle];
    // Con algo señalado, los músculos se apagan para que no se confundan con eso.
    if (calm || !worked) return TONES.other;
    return muscle === worked.main ? TONES.main : worked.helpers.includes(muscle) ? TONES.helper : TONES.other;
  };
  return skin.muscles.flatMap((muscle, i) => {
    const lit = zone !== null && skin.zones[i] === zone && muscle !== 'base';
    const deep = GROOVE + (1 - GROOVE) * Math.min(1, skin.shades[i] * 1.5);
    return rgb(lit ? HIGHLIGHT : toneOf(muscle)).map((v) => v * deep);
  });
}

const ALONG = new Vector3(0, 0, 1);

export function PersonMesh({
  sex,
  person,
  worked,
  zone,
  calm,
  faint,
  progressRef,
  onFail,
  children,
}: {
  /** De cuál cuerpo es; si cambia, se vuelve a montar. */
  sex: Sex;
  person: Person;
  worked: Worked | null;
  zone: Zone | null;
  /** Hay algo señalado. */
  calm: boolean;
  /** Casi transparente, para ver la parte señalada. */
  faint: boolean;
  /** En qué punto va el movimiento, de 0 a 1. */
  progressRef: RefObject<number>;
  onFail: (e: unknown) => void;
  /** Lo que lleva cada quien, en el orden de `person.held`. */
  children: ReactNode[];
}) {
  const [{ solid, ghost, mask, uniforms }] = useState(() => bodyMaterials(BUILDS[sex]));
  const groups = useRef<(Group | null)[]>([]);
  const skin = personSkin(person.openHands ? 'open' : 'fist', sex);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(skin.points, 3));
    g.setAttribute('joint', new Float32BufferAttribute(skin.joints, 1));
    g.setAttribute('follows', new Float32BufferAttribute(skin.weights, 1));
    // Sin puntos compartidos entre caras: así cada faceta se ve plana.
    g.computeVertexNormals();
    return g;
  }, [skin]);
  const colors = useMemo(
    () => new Float32BufferAttribute(paint(skin, worked, zone, calm), 3),
    [skin, worked, zone, calm],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      for (const m of [solid, ghost, mask]) m.dispose();
    },
    [geometry, solid, ghost, mask],
  );

  useSafeFrame(() => {
    const frame = solve(person.pose(progressRef.current), BUILDS[sex]);
    frame.at.forEach((p, i) => {
      const [before, after] = [frame.before[i], frame.after[i]];
      uniforms.nowAt.value[i].set(...p);
      uniforms.turnBefore.value[i].set(...before);
      uniforms.turnAfter.value[i].set(...after);
      // Un mismo giro se puede escribir de dos maneras: se usa la más cercana, para no dar la vuelta larga.
      if (uniforms.turnBefore.value[i].dot(uniforms.turnAfter.value[i]) < 0) uniforms.turnAfter.value[i].negate();
    });
    const [left, right] = frame.grips;
    person.held.forEach(({ by, aim }, i) => {
      const group = groups.current[i];
      if (!group) return;
      const hand = by === 'right' ? right : left;
      const at: Vec3 = by === 'both' ? mix3(left.at, right.at, 0.5) : hand.at;
      group.position.set(...at);
      const along: Vec3 | null =
        aim === 'forearms'
          ? mix3(left.forearm, right.forearm, 0.5)
          : aim
            ? 'to' in aim
              ? sub(aim.to, at)
              : aim.along
            : by === 'both'
              ? null
              : hand.along;
      if (along) group.quaternion.setFromUnitVectors(ALONG, new Vector3(...along).normalize());
    });
  }, onFail);

  return (
    <group rotation-y={person.turn ?? 0}>
      <group rotation-x={person.tip ?? 0}>
        {faint ? <mesh geometry={geometry} material={mask} renderOrder={1} frustumCulled={false} /> : null}
        <mesh geometry={geometry} material={faint ? ghost : solid} renderOrder={2} frustumCulled={false}>
          <primitive attach="geometry-attributes-color" object={colors} />
        </mesh>
        {children.map((held, i) => (
          <group
            key={i}
            ref={(g) => {
              groups.current[i] = g;
            }}>
            {held}
          </group>
        ))}
      </group>
    </group>
  );
}
