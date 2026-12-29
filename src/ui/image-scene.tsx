// La textura del fondo de la imagen: un degradado, una luz detrás del cuerpo y su dibujo, que se apaga donde van los datos.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { type Focus, type Scene, type Tone, sceneShapes } from '@/domain/image-scenes';

/** De arriba abajo, y la luz. */
const LIGHTS: Record<Tone, { top: string; bottom: string; glow: string; shine: number }> = {
  negro: { top: '#1E1F21', bottom: '#060606', glow: '#8A8D92', shine: 0.22 },
  gris: { top: '#8B8D91', bottom: '#2B2C2E', glow: '#D5D7DA', shine: 0.3 },
  blanco: { top: '#FAFAFA', bottom: '#DEDFE1', glow: '#FFFFFF', shine: 0.9 },
};

export function ImageScene({
  scene,
  width,
  height,
  focus,
}: {
  scene: Scene;
  width: number;
  height: number;
  focus: Focus;
}) {
  // Puede haber varios a la vez en la pantalla (las muestras): cada uno con sus propios degradados.
  const id = useId().replace(/[^\w]/g, '');
  const { top, bottom, glow, shine } = LIGHTS[scene.tone];
  const calm = Math.min(0.9, (focus.y + focus.r * 1.25) / height);
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}base`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
        <RadialGradient
          id={`${id}glow`}
          cx={focus.x}
          cy={focus.y}
          r={focus.r * 1.5}
          fx={focus.x}
          fy={focus.y}
          gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={glow} stopOpacity={shine} />
          <Stop offset="1" stopColor={glow} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`${id}calm`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset={calm * 0.6} stopColor={bottom} stopOpacity="0" />
          <Stop offset={calm} stopColor={bottom} stopOpacity="0.8" />
          <Stop offset="1" stopColor={bottom} stopOpacity="0.95" />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id}base)`} />
      <Rect width={width} height={height} fill={`url(#${id}glow)`} />
      {sceneShapes(scene, width, height, focus).map((s, i) => (
        <Path
          key={i}
          d={s.d}
          fill={s.fill ?? 'none'}
          fillOpacity={s.fill ? s.opacity : undefined}
          stroke={s.stroke}
          strokeWidth={s.width}
          strokeOpacity={s.stroke ? s.opacity : undefined}
        />
      ))}
      <Rect width={width} height={height} fill={`url(#${id}calm)`} />
    </>
  );
}

/** La muestra de un fondo, para escogerlo. Llena su caja. */
export function SceneSample({ texture, tone }: Scene) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" viewBox="0 0 180 120" preserveAspectRatio="xMidYMid slice">
        <ImageScene scene={{ texture, tone }} width={180} height={120} focus={{ x: 90, y: 54, r: 52 }} />
      </Svg>
    </View>
  );
}
