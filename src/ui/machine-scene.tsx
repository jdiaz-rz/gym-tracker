/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// Dibuja en 3D una máquina de `domain/machine-3d`: luces, cámara y movimiento. Se carga solo cuando se muestra.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import { type BufferGeometry, CylinderGeometry, type Group, LatheGeometry, Quaternion, Vector2, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import type { Finish, Machine3D, PartId, Piece } from '@/domain/machine-3d';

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

function Rig({ machine, lookRef }: { machine: Machine3D; lookRef: RefObject<Look> }) {
  useFrame(({ camera, size }) => {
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
  });
  return null;
}

function Moving({
  machine,
  selected,
  playing,
  onDone,
}: {
  machine: Machine3D;
  selected: PartId | null;
  playing: boolean;
  onDone: () => void;
}) {
  const group = useRef<Group>(null);
  const time = useRef(0);
  useFrame((_, delta) => {
    if (!playing || !group.current) return;
    // En un celular lento va a su ritmo real; solo se recorta un tirón largo.
    time.current += Math.min(delta, 0.4);
    const ended = time.current >= REP_SECONDS * REPS;
    if (ended) time.current = 0;
    const k = (1 - Math.cos((time.current / REP_SECONDS) * 2 * Math.PI)) / 2;
    const [x, y, z] = machine.moving.travel;
    group.current.position.set(x * k, y * k, z * k);
    if (ended) onDone();
  });
  return (
    <group ref={group}>
      {machine.moving.pieces.map((p, i) => (
        <PieceMesh key={i} piece={p} selected={selected} />
      ))}
    </group>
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

export default function MachineScene({
  machine,
  lookRef,
  redrawRef,
  playing,
  selected,
  background,
  onDone,
}: {
  machine: Machine3D;
  lookRef: RefObject<Look>;
  redrawRef: RefObject<() => void>;
  playing: boolean;
  selected: PartId | null;
  background: string;
  onDone: () => void;
}) {
  return (
    <Canvas flat frameloop={playing ? 'always' : 'demand'} camera={{ fov: FOV, near: 0.1, far: 40 }}>
      <color attach="background" args={[background]} />
      <hemisphereLight args={['#FFFFFF', '#3A3A40', 1.5]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.1} />
      <directionalLight position={[4, 2.5, -4]} intensity={1.1} />
      <Rig machine={machine} lookRef={lookRef} />
      <Redraw redrawRef={redrawRef} />
      {machine.fixed.map((p, i) => (
        <PieceMesh key={i} piece={p} selected={selected} />
      ))}
      <Moving machine={machine} selected={selected} playing={playing} onDone={onDone} />
    </Canvas>
  );
}
