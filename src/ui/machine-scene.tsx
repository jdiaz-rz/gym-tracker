/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// Dibuja en 3D una máquina de `domain/machine-3d`: luces, cámara y movimiento. Se carga solo cuando se muestra.
import { Canvas } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import {
  type BufferGeometry,
  CylinderGeometry,
  type Group,
  LatheGeometry,
  type Mesh,
  Quaternion,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { BUILDS, solve } from '@/domain/figure-3d/rig';
import type { Zone } from '@/domain/figure-3d/skin';
import { mix, mix3 } from '@/domain/figure-3d/space';
import type { Cable, CableEnd, Finish, Machine3D, Motion, PartId, Person, Piece, Vec3 } from '@/domain/machine-3d';
import { moved, placedIn, workingHand } from '@/domain/machine-3d';
import type { Sex } from '@/domain/profile';
import { useFigureSex } from '@/ui/current-figure';
import { PersonMesh, type Worked } from '@/ui/person-mesh';
import { type Look, Redraw, guardRender, useSafeFrame } from '@/ui/scene-parts';

const FOV = 32;
/** Lo que dura una repetición y cuántas hace antes de detenerse sola (para no gastar batería). */
const REP_SECONDS = 3.8;
const REPS = 4;

const FINISHES: Record<Finish, { color: string; metalness: number; roughness: number }> = {
  frame: { color: '#8D939B', metalness: 0.25, roughness: 0.5 },
  steel: { color: '#DADEE3', metalness: 0.35, roughness: 0.28 },
  pad: { color: '#3B3C43', metalness: 0, roughness: 0.75 },
  plate: { color: '#4A4D54', metalness: 0.2, roughness: 0.55 },
  rubber: { color: '#1C1C1F', metalness: 0, roughness: 0.9 },
  accent: { color: '#B32321', metalness: 0.05, roughness: 0.5 },
};
const HIGHLIGHT = '#F0503F';
const CABLE_COLOR = '#C9CDD3';

const UP = new Vector3(0, 1, 0);

function discProfile(radius: number, width: number): Vector2[] {
  const h = width / 2;
  const side: [number, number][] = [
    [0.027, h],
    [0.06, h],
    [0.072, h * 0.45],
    [radius * 0.76, h * 0.45],
    [radius * 0.84, h],
    [radius * 0.96, h],
    [radius, h * 0.6],
  ];
  return [...side.map(([r, y]) => new Vector2(r, -y)), ...side.reverse().map(([r, y]) => new Vector2(r, y))];
}

/** Forma, posición y giro de una pieza. */
function build(piece: Piece): { geometry: BufferGeometry; position: Vector3; quaternion: Quaternion } {
  if (piece.kind === 'block') {
    const [x, y, z] = piece.size;
    return {
      geometry: new RoundedBoxGeometry(x, y, z, 3, piece.round ?? 0.01),
      position: new Vector3(...piece.at),
      quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), piece.tilt ?? 0),
    };
  }
  if (piece.kind === 'disc') {
    return {
      geometry: new LatheGeometry(discProfile(piece.radius, piece.width), 40),
      position: new Vector3(...piece.at),
      quaternion: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2),
    };
  }
  const from = new Vector3(...piece.from);
  const along = new Vector3(...piece.to).sub(from);
  const length = along.length();
  const w = piece.width;
  return {
    geometry: piece.square
      ? new RoundedBoxGeometry(w, length, w, 2, w * 0.14)
      : new CylinderGeometry(w / 2, w / 2, length, 20),
    position: from.addScaledVector(along, 0.5),
    quaternion: new Quaternion().setFromUnitVectors(UP, along.normalize()),
  };
}

function PieceMesh({ piece, selected }: { piece: Piece; selected: PartId | null }) {
  const { geometry, position, quaternion } = useMemo(() => build(piece), [piece]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const lit = selected !== null && piece.part === selected;
  // Con una parte señalada, lo rojo del dibujo se apaga para que no se confunda con ella.
  const look = FINISHES[selected !== null && piece.finish === 'accent' ? 'frame' : piece.finish];
  return (
    <mesh geometry={geometry} position={position} quaternion={quaternion}>
      <meshStandardMaterial
        color={lit ? HIGHLIGHT : look.color}
        metalness={lit ? 0 : look.metalness}
        roughness={look.roughness}
        emissive={lit ? HIGHLIGHT : '#000000'}
        emissiveIntensity={lit ? 0.35 : 0}
      />
    </mesh>
  );
}

/** Cuánto se ve alrededor de la mano cuando se señala, en metros. */
const NEAR_HAND = 0.24;

/** Dónde está la mano que se mira de cerca: la que trabaja o, si son las dos, la más cercana a la cámara. */
function handAt(person: Person, sex: Sex, k: number, yaw: number): Vec3 {
  const spots = solve(person.pose(k), BUILDS[sex]).grips.map(({ at }) => placedIn(person, at));
  const only = workingHand(person);
  if (only !== null) return spots[only];
  const near = ([x, , z]: Vec3) => x * Math.sin(yaw) + z * Math.cos(yaw);
  return near(spots[1]) > near(spots[0]) ? spots[1] : spots[0];
}

/** La cámara. Al señalar las manos se acerca despacio a una de ellas, para que se vea cómo agarra. */
function Rig({
  machine,
  sex,
  onHand,
  progressRef,
  lookRef,
  onFail,
}: {
  machine: Machine3D;
  sex: Sex;
  onHand: boolean;
  progressRef: RefObject<number>;
  lookRef: RefObject<Look>;
  onFail: (e: unknown) => void;
}) {
  // De 0 (se ve todo) a 1 (junto a la mano).
  const closer = useRef(onHand ? 1 : 0);
  useSafeFrame(({ camera, size, invalidate }, delta) => {
    const { yaw, pitch, zoom } = lookRef.current;
    const half = Math.tan(((FOV / 2) * Math.PI) / 180);
    const goal = onHand ? 1 : 0;
    closer.current += (goal - closer.current) * Math.min(1, Math.min(delta, 0.04) * 7);
    if (Math.abs(goal - closer.current) < 0.004) closer.current = goal;
    else invalidate();
    const k = closer.current;
    const center =
      k > 0 && machine.person
        ? mix3(machine.center, handAt(machine.person, sex, progressRef.current, yaw), k)
        : machine.center;
    const radius = mix(machine.radius, NEAR_HAND, k);
    // Que quepa a lo alto y a lo ancho.
    const distance = radius / Math.sin(Math.atan(half * Math.min(1, size.width / size.height))) / zoom;
    const [x, y, z] = center;
    camera.position.set(
      x + distance * Math.sin(yaw) * Math.cos(pitch),
      y + distance * Math.sin(pitch),
      z + distance * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(x, y, z);
  }, onFail);
  return null;
}

const CABLE_WIDTH = 0.012;

/** Pone un cable entre sus dos puntas cuando el movimiento va en `k` (0 al empezar, 1 al final). */
function stretch(mesh: Mesh, cable: Cable, moving: Motion[], k: number) {
  const point = (end: CableEnd) =>
    new Vector3(...(end.moves === undefined ? end.at : moved(moving[end.moves], end.at, k)));
  const from = point(cable.from);
  const along = point(cable.to).sub(from);
  const length = Math.max(along.length(), 0.001);
  mesh.position.copy(from).addScaledVector(along, 0.5);
  mesh.scale.set(CABLE_WIDTH, length, CABLE_WIDTH);
  mesh.quaternion.setFromUnitVectors(UP, along.divideScalar(length));
}

function Moving({
  machine,
  selected,
  playing,
  start,
  progressRef,
  onDone,
  onFail,
}: {
  machine: Machine3D;
  selected: PartId | null;
  playing: boolean;
  start: number;
  /** Aquí deja en qué punto va, de 0 a 1, para que la persona lo siga. */
  progressRef: RefObject<number>;
  onDone: () => void;
  onFail: (e: unknown) => void;
}) {
  const { moving, cables = [], loop } = machine;
  const total = loop ? Math.round((REP_SECONDS * REPS) / loop) * loop : REP_SECONDS * REPS;
  const groups = useRef<(Group | null)[]>([]);
  const lines = useRef<(Mesh | null)[]>([]);
  const time = useRef(loop ? start * loop : (Math.acos(1 - 2 * start) / (2 * Math.PI)) * REP_SECONDS);
  useSafeFrame((_, delta) => {
    // En un celular lento va a su ritmo real; solo se recorta un tirón largo.
    if (playing) time.current += Math.min(delta, 0.4);
    const ended = time.current >= total;
    if (ended) time.current = 0;
    const k = loop ? (time.current / loop) % 1 : (1 - Math.cos((time.current / REP_SECONDS) * 2 * Math.PI)) / 2;
    progressRef.current = k;
    moving.forEach((motion, i) => {
      const group = groups.current[i];
      if (!group) return;
      group.position.set(...moved(motion, [0, 0, 0], k));
      if (motion.spin) group.quaternion.set(...motion.spin.to(k));
      else if (motion.turn) group.rotation[motion.turn.axis ?? 'z'] = motion.turn.angle * k;
    });
    cables.forEach((cable, i) => {
      const mesh = lines.current[i];
      if (mesh) stretch(mesh, cable, moving, k);
    });
    if (ended) onDone();
  }, onFail);
  return (
    <>
      {moving.map(({ pieces }, i) => (
        <group
          key={i}
          ref={(g) => {
            groups.current[i] = g;
          }}>
          {pieces.map((p, j) => (
            <PieceMesh key={j} piece={p} selected={selected} />
          ))}
        </group>
      ))}
      {cables.map((_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            lines.current[i] = m;
          }}>
          <cylinderGeometry args={[0.5, 0.5, 1, 8]} />
          <meshStandardMaterial color={CABLE_COLOR} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

/** Lo que se puede señalar: una parte del equipo o, con peso libre, del cuerpo. */
export type Target = { part: PartId } | { zone: Zone };

export type SceneProps = {
  machine: Machine3D;
  worked: Worked | null;
  lookRef: RefObject<Look>;
  redrawRef: RefObject<() => void>;
  playing: boolean;
  /** En qué punto de la repetición empieza, de 0 a 1. */
  start?: number;
  selected: Target | null;
  /** En null queda transparente. */
  background: string | null;
  onDone: () => void;
  onDrawn: () => void;
  onFail: (e: unknown) => void;
};

export default function MachineScene({
  machine,
  worked,
  lookRef,
  redrawRef,
  playing,
  start = 0,
  selected,
  background,
  onDone,
  onDrawn,
  onFail,
}: SceneProps) {
  const progress = useRef(0);
  const part = selected && 'part' in selected ? selected.part : null;
  const zone = selected && 'zone' in selected ? selected.zone : null;
  const { person } = machine;
  const sex = useFigureSex();
  // Lo que lleva en las manos se ve bien; el resto lo puede tapar.
  const covers = part !== null && !person?.held.some(({ pieces }) => pieces.some((p) => p.part === part));
  return (
    <Canvas
      flat
      frameloop={playing ? 'always' : 'demand'}
      camera={{ fov: FOV, near: 0.1, far: 40 }}
      onCreated={(state) => guardRender(state, onDrawn, onFail)}>
      {background ? <color attach="background" args={[background]} /> : null}
      <hemisphereLight args={['#FFFFFF', '#3A3A40', 1.5]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.1} />
      <directionalLight position={[4, 2.5, -4]} intensity={1.1} />
      <Rig
        machine={machine}
        sex={sex}
        onHand={zone === 'manos'}
        progressRef={progress}
        lookRef={lookRef}
        onFail={onFail}
      />
      <Redraw redrawRef={redrawRef} />
      {machine.fixed.map((p, i) => (
        <PieceMesh key={i} piece={p} selected={part} />
      ))}
      <Moving
        machine={machine}
        selected={part}
        playing={playing}
        start={start}
        progressRef={progress}
        onDone={onDone}
        onFail={onFail}
      />
      {/* Va después de lo que se mueve: así en cada cuadro ya sabe en qué punto va. */}
      {person ? (
        <PersonMesh
          key={sex}
          sex={sex}
          person={person}
          worked={worked}
          zone={zone}
          calm={selected !== null}
          faint={covers}
          progressRef={progress}
          onFail={onFail}>
          {person.held.map(({ pieces }) => pieces.map((p, i) => <PieceMesh key={i} piece={p} selected={part} />))}
        </PersonMesh>
      ) : null}
    </Canvas>
  );
}
