/* eslint-disable react/no-unknown-property -- las etiquetas del 3D no son de HTML */
// Dibuja el cuerpo de `domain/body-3d` con un color por músculo. Se carga solo cuando se muestra.
import { Canvas, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo } from 'react';
import { BufferGeometry, Color, Float32BufferAttribute, type Object3D, Raycaster, Vector2 } from 'three';

import type { Muscle } from '@/domain/anatomy';
import { BODY_VIEW, type BodyPart, bodyParts } from '@/domain/body-3d';
import type { Sex } from '@/domain/profile';
import { type Look, Redraw, guardRender, useSafeFrame } from '@/ui/scene-parts';

const FOV = 24;
/** Lo que no es músculo. */
const DARK = { base: '#333333', rest: '#4A4A4A', hair: '#969696' };
const LIGHT: typeof DARK = { base: '#A0A0A0', rest: '#C0C0C0', hair: '#8A8A8A' };
/** Qué tan oscuro queda el surco entre músculos (1 = igual que el resto). */
const GROOVE = 0.62;

/** Qué músculo hay en un punto del cuadro (de 0 a 1, desde arriba a la izquierda). */
export type Pick = (x: number, y: number) => Muscle | null;

/** Al elegir un músculo, él conserva su color (es su rango) y lo demás se acerca al fondo. */
const DIMMED = 0.7;

function Part({ part, color, dim, light }: { part: BodyPart; color: string; dim: boolean; light: boolean }) {
  const shown = useMemo(
    () => new Color(color).lerp(new Color(light ? '#FFFFFF' : '#000000'), dim ? DIMMED : 0),
    [color, dim, light],
  );
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(part.triangles, 3));
    // Los bordes de cada músculo van más oscuros: así se separan aunque la luz les dé de frente.
    const tones = part.shades.flatMap((s) => Array<number>(3).fill(GROOVE + (1 - GROOVE) * Math.min(1, s * 1.5)));
    g.setAttribute('color', new Float32BufferAttribute(tones, 3));
    // Sin puntos compartidos entre caras: así cada faceta se ve plana.
    g.computeVertexNormals();
    return g;
  }, [part]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} name={part.muscle ?? ''}>
      <meshStandardMaterial color={shown} vertexColors metalness={0.05} roughness={0.62} />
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
  sex: Sex;
  colors: Record<Muscle, string>;
  selected: Muscle | null;
  lookRef: RefObject<Look>;
  redrawRef: RefObject<() => void>;
  pickRef: RefObject<Pick>;
  background: string;
  light: boolean;
  onDrawn: () => void;
  onFail: (e: unknown) => void;
};

export default function BodyScene({
  sex,
  colors,
  selected,
  lookRef,
  redrawRef,
  pickRef,
  background,
  light,
  onDrawn,
  onFail,
}: BodySceneProps) {
  const gray = light ? LIGHT : DARK;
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
      {bodyParts(sex).map((part) => (
        <Part
          key={part.muscle ?? part.kind}
          part={part}
          color={part.muscle ? colors[part.muscle] : part.kind === 'muscle' ? gray.rest : gray[part.kind]}
          light={light}
          dim={selected !== null && part.muscle !== selected}
        />
      ))}
    </Canvas>
  );
}
