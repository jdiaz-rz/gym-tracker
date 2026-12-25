// Lo que comparten las escenas en 3D (máquinas y cuerpo): la mirada, redibujar cuando se pide y atrapar errores.
import { type RootState, useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect } from 'react';

/** Desde dónde se mira: giro y altura en radianes, y acercamiento. Lo cambian los dedos. */
export type Look = { yaw: number; pitch: number; zoom: number };

/** Lo que pasa en cada cuadro ocurre fuera de React: sin atraparlo aquí, un error cerraría la app. */
export function useSafeFrame(step: (state: RootState, delta: number) => void, onFail: (e: unknown) => void) {
  useFrame((state, delta) => {
    try {
      step(state, delta);
    } catch (e) {
      onFail(e);
    }
  });
}

const SETTLE_MS = [50, 150, 400, 900];

/** Entrega la función que pide dibujar de nuevo cuando la escena está quieta. */
export function Redraw({ redrawRef }: { redrawRef: RefObject<() => void> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    redrawRef.current = () => invalidate();
  }, [invalidate, redrawRef]);
  // Al cambiar de tamaño, Android acomoda la superficie un poco después: lo pintado antes queda corrido.
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const timers = SETTLE_MS.map((ms) => setTimeout(() => invalidate(), ms));
    return () => timers.forEach(clearTimeout);
  }, [width, height, invalidate]);
  return null;
}

/** Avisa cuando sale el primer dibujo y atrapa lo que falle al dibujar. */
export function guardRender({ gl }: RootState, onDrawn: () => void, onFail: (e: unknown) => void) {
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
