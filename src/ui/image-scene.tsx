// El fondo de la imagen: un degradado, una luz detrás del cuerpo y su dibujo, que se apaga donde van los datos.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { type Focus, type SceneBack, sceneShapes } from '@/domain/image-scenes';

/** De arriba abajo, y la luz. */
const TONES: Record<SceneBack, { top: string; bottom: string; glow: string; shine: number }> = {
  negro: { top: '#1B1C1F', bottom: '#060606', glow: '#8E1B1B', shine: 0.42 },
  rojo: { top: '#A01D1D', bottom: '#430909', glow: '#D23A3A', shine: 0.5 },
  claro: { top: '#FFFFFF', bottom: '#DEDFE1', glow: '#FFFFFF', shine: 0.9 },
  grafito: { top: '#3C4249', bottom: '#121416', glow: '#7B8692', shine: 0.35 },
  azul: { top: '#3E86D2', bottom: '#06152B', glow: '#A9D6FF', shine: 0.5 },
  morado: { top: '#54278A', bottom: '#150824', glow: '#C06BE0', shine: 0.45 },
  verde: { top: '#23613C', bottom: '#07150C', glow: '#7FCB7A', shine: 0.3 },
};

export function ImageScene({
  back,
  width,
  height,
  focus,
}: {
  back: SceneBack;
  width: number;
  height: number;
  focus: Focus;
}) {
  // Puede haber varios a la vez en la pantalla (las muestras): cada uno con sus propios degradados.
  const id = useId().replace(/[^\w]/g, '');
  const { top, bottom, glow, shine } = TONES[back];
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
      {sceneShapes(back, width, height, focus).map((s, i) => (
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
export function SceneSample({ back }: { back: SceneBack }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%" viewBox="0 0 180 120" preserveAspectRatio="xMidYMid slice">
        <ImageScene back={back} width={180} height={120} focus={{ x: 90, y: 54, r: 52 }} />
      </Svg>
    </View>
  );
}
