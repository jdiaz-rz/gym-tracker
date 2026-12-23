/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// Dibuja un cuerpo hecho de partes, con un color por músculo. Se carga solo cuando se muestra.
import { Canvas, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, type Object3D, Raycaster, Vector2 } from 'three';

import type { Muscle } from '@/domain/anatomy';
import { BODY_VIEW, type BodyPart } from '@/domain/body-3d';
import { type Look, Redraw, guardRender, useSafeFrame } from '@/ui/scene-parts';

const FOV = 24;
const BASE = '#333333';
const PLAIN = '#4A4A4A';
/** Qué tan oscuro queda el surco entre músculos (1 = igual que el resto). */
const GROOVE = 0.62;
/** En la anatomía real el tono ya viene calculado: es la luz que le llega a cada punto. */
const REAL_GROOVE = 0.22;

/** Qué músculo hay en un punto del cuadro (de 0 a 1, desde arriba a la izquierda). */
export type Pick = (x: number, y: number) => Muscle | null;

function Part({ part, color, lit }: { part: BodyPart; color: string; lit: boolean }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(part.triangles, 3));
    // Los bordes de cada músculo van más oscuros: así se separan aunque la luz les dé de frente.
    const tones = part.shades.flatMap((s) =>
      Array<number>(3).fill(
        part.corners ? REAL_GROOVE + (1.15 - REAL_GROOVE) * s : GROOVE + (1 - GROOVE) * Math.min(1, s * 1.5),
      ),
    );
    g.setAttribute('color', new Float32BufferAttribute(tones, 3));
    // Sin puntos compartidos entre caras, cada faceta se ve plana.
    if (part.corners) g.setIndex(part.corners);
    g.computeVertexNormals();
    return g;
  }, [part]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} name={part.muscle ?? ''}>
      <meshStandardMaterial
        color={color}
        vertexColors
        metalness={0.05}
        roughness={0.62}
        emissive={lit ? '#FFFFFF' : '#000000'}
        emissiveIntensity={lit ? 0.32 : 0}
      />
    </mesh>
  );
}

function Rig({ lookRef, onFail }: { lookRef: RefObject<Look>; onFail: (e: unknown) => void }) {
  useSafeFrame(({ camera, size }) => {
    const { yaw, pitch, zoom } = lookRef.current;
    const half = Math.tan(((FOV / 2) * Math.PI) / 180);
    const { halfHeight, halfWidth, center } = BODY_VIEW;
    // Que quepa a lo alto y a lo ancho.
    const distance = Math.max(halfHeight / half, halfWidth / (half * (size.width / size.height))) / zoom + 0.15;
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

/** Un dedo cae seguido en el surco entre dos músculos: se busca alrededor, cada vez más lejos (en puntos). */
const REACH = [0, 8, 16];
const AROUND = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);

/** Entrega la función que dice qué músculo se tocó, o el más cercano. */
function Picker({ pickRef }: { pickRef: RefObject<Pick> }) {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const ray = new Raycaster();
    const muscleAt = (x: number, y: number): Muscle | null => {
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera);
      const hit: Object3D | undefined = ray.intersectObjects(scene.children, true)[0]?.object;
      return hit?.name ? (hit.name as Muscle) : null;
    };
    pickRef.current = (x, y) => {
      camera.updateMatrixWorld();
      for (const reach of REACH)
        for (const [dx, dy] of reach === 0 ? [[0, 0]] : AROUND) {
          const m = muscleAt(x + (dx * reach) / size.width, y + (dy * reach) / size.height);
          if (m) return m;
        }
      return null;
    };
  }, [camera, scene, size, pickRef]);
  return null;
}

export type BodySceneProps = {
  parts: BodyPart[];
  colors: Record<Muscle, string>;
  selected: Muscle | null;
  lookRef: RefObject<Look>;
  redrawRef: RefObject<() => void>;
  pickRef: RefObject<Pick>;
  background: string;
  onDrawn: () => void;
  onFail: (e: unknown) => void;
};

export function BodyScene({
  parts,
  colors,
  selected,
  lookRef,
  redrawRef,
  pickRef,
  background,
  onDrawn,
  onFail,
}: BodySceneProps) {
  return (
    <Canvas
      flat
      frameloop="demand"
      camera={{ fov: FOV, near: 0.1, far: 40 }}
      onCreated={(state) => guardRender(state, onDrawn, onFail)}>
      <color attach="background" args={[background]} />
      <hemisphereLight args={['#FFFFFF', '#2A2A2E', 1.4]} />
      <directionalLight position={[-3, 4, 4]} intensity={2.6} />
      <directionalLight position={[3, 4, -4]} intensity={2.6} />
      <directionalLight position={[4, 1, 1]} intensity={0.7} />
      <Rig lookRef={lookRef} onFail={onFail} />
      <Redraw redrawRef={redrawRef} />
      <Picker pickRef={pickRef} />
      {parts.map((part) => (
        <Part
          key={part.muscle ?? (part.base ? 'base' : 'resto')}
          part={part}
          color={part.muscle ? colors[part.muscle] : part.base ? BASE : PLAIN}
          lit={selected !== null && part.muscle === selected}
        />
      ))}
    </Canvas>
  );
}
