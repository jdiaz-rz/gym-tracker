/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// Dibuja en 3D una máquina de `domain/machine-3d`: luces, cámara y movimiento. Se carga solo cuando se muestra.
import { Canvas, type RootState, useFrame, useThree } from '@react-three/fiber';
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

import type { Cable, CableEnd, Finish, Machine3D, Motion, PartId, Piece } from '@/domain/machine-3d';
import { moved } from '@/domain/machine-3d';

/** Desde dónde se mira: giro y altura en radianes, y acercamiento. Lo cambian los dedos. */
export type Look = { yaw: number; pitch: number; zoom: number };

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

/** Lo que pasa en cada cuadro ocurre fuera de React: sin atraparlo aquí, un error cerraría la app. */
function useSafeFrame(step: (state: RootState, delta: number) => void, onFail: (e: unknown) => void) {
  useFrame((state, delta) => {
    try {
      step(state, delta);
    } catch (e) {
      onFail(e);
    }
  });
}

function Rig({
  machine,
  lookRef,
  onFail,
}: {
  machine: Machine3D;
  lookRef: RefObject<Look>;
  onFail: (e: unknown) => void;
}) {
  useSafeFrame(({ camera, size }) => {
    const { yaw, pitch, zoom } = lookRef.current;
    const half = Math.tan(((FOV / 2) * Math.PI) / 180);
    // Que quepa a lo alto y a lo ancho.
    const distance = machine.radius / Math.sin(Math.atan(half * Math.min(1, size.width / size.height))) / zoom;
    const [x, y, z] = machine.center;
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
  onDone,
  onFail,
}: {
  machine: Machine3D;
  selected: PartId | null;
  playing: boolean;
  onDone: () => void;
  onFail: (e: unknown) => void;
}) {
  const { moving, cables = [] } = machine;
  const groups = useRef<(Group | null)[]>([]);
  const lines = useRef<(Mesh | null)[]>([]);
  const time = useRef(0);
  useSafeFrame((_, delta) => {
    // En un celular lento va a su ritmo real; solo se recorta un tirón largo.
    if (playing) time.current += Math.min(delta, 0.4);
    const ended = time.current >= REP_SECONDS * REPS;
    if (ended) time.current = 0;
    const k = (1 - Math.cos((time.current / REP_SECONDS) * 2 * Math.PI)) / 2;
    moving.forEach((motion, i) => {
      const group = groups.current[i];
      if (!group) return;
      group.position.set(...moved(motion, [0, 0, 0], k));
      if (motion.turn) group.rotation[motion.turn.axis ?? 'z'] = motion.turn.angle * k;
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

/** Entrega la función que pide dibujar de nuevo cuando la escena está quieta. */
function Redraw({ redrawRef }: { redrawRef: RefObject<() => void> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    redrawRef.current = () => invalidate();
  }, [invalidate, redrawRef]);
  return null;
}

/** Avisa cuando sale el primer dibujo y atrapa lo que falle al dibujar. */
function guardRender({ gl }: RootState, onDrawn: () => void, onFail: (e: unknown) => void) {
  const draw = gl.render.bind(gl);
  let state: 'waiting' | 'drawn' | 'failed' = 'waiting';
  gl.render = (scene, camera) => {
    if (state === 'failed') return;
    try {
      draw(scene, camera);
      if (state === 'waiting') onDrawn();
      state = 'drawn';
    } catch (e) {
      state = 'failed';
      onFail(e);
    }
  };
}

export type SceneProps = {
  machine: Machine3D;
  lookRef: RefObject<Look>;
  redrawRef: RefObject<() => void>;
  playing: boolean;
  selected: PartId | null;
  background: string;
  onDone: () => void;
  onDrawn: () => void;
  onFail: (e: unknown) => void;
};

export default function MachineScene({
  machine,
  lookRef,
  redrawRef,
  playing,
  selected,
  background,
  onDone,
  onDrawn,
  onFail,
}: SceneProps) {
  return (
    <Canvas
      flat
      frameloop={playing ? 'always' : 'demand'}
      camera={{ fov: FOV, near: 0.1, far: 40 }}
      onCreated={(state) => guardRender(state, onDrawn, onFail)}>
      <color attach="background" args={[background]} />
      <hemisphereLight args={['#FFFFFF', '#3A3A40', 1.5]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.1} />
      <directionalLight position={[4, 2.5, -4]} intensity={1.1} />
      <Rig machine={machine} lookRef={lookRef} onFail={onFail} />
      <Redraw redrawRef={redrawRef} />
      {machine.fixed.map((p, i) => (
        <PieceMesh key={i} piece={p} selected={selected} />
      ))}
      <Moving machine={machine} selected={selected} playing={playing} onDone={onDone} onFail={onFail} />
    </Canvas>
  );
}
