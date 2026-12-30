// La imagen de un título para compartir: la insignia, el nombre, cuánto se lleva entrenando y la marca de la app.
import type { Ref } from 'react';
import { View } from 'react-native';
import Svg, { G, Path, Rect, Text } from 'react-native-svg';

import type { Texture } from '@/domain/image-scenes';
import { IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { previewWidth } from '@/ui/image-actions';
import { ImageBrand, drawnType } from '@/ui/image-brand';
import { ImageScene } from '@/ui/image-scene';
import { BadgeDrawing, badgeBox } from '@/ui/level-badge';

/** Los fondos: el escudo de la pantalla del título, o un dibujo de los que ya se ganaron al llegar al primero. */
export const TITLE_SCENES = ['escudo', 'montanas', 'discos'] as const satisfies readonly (Texture | 'escudo')[];
export type TitleSceneId = (typeof TITLE_SCENES)[number];

/** Las dos caras oscuras que van detrás, en un cuadro de 390 × 844. */
export const TITLE_BACK = [
  ['#1A0B0B', 'M195 90L470 230 420 560 195 700-30 560-80 230z'],
  ['#260D0D', 'M195 150L400 250 366 520 195 630 24 520-10 250z'],
] as const;
const BLACK = '#0A0A0A';

/** Dónde va cada cosa. `back`: cuánto se sube el escudo de atrás. */
const PLACE: Record<
  ImageShape,
  { badge: number; top: number; back: number; lead: [number, number]; title: [number, number]; note: [number, number] }
> = {
  historia: { badge: 260, top: 92, back: 60, lead: [418, 20], title: [476, 52], note: [512, 15] },
  cuadrada: { badge: 168, top: 42, back: 215, lead: [244, 15], title: [288, 42], note: [316, 14] },
};

export function TitleImage({
  ref,
  shape,
  scene,
  level,
  lead,
  title,
  note,
}: {
  ref: Ref<Svg>;
  shape: ImageShape;
  scene: TitleSceneId;
  level: number;
  lead: string;
  title: string;
  note: string;
}) {
  const { width, height } = IMAGE_SIZES[shape];
  const at = PLACE[shape];
  const shown = previewWidth(shape);
  const [x, y, w, h] = badgeBox(level);
  const scale = at.badge / h;
  const middle = width / 2;
  // Las palabras largas («Unstoppable») se achican para no salirse.
  const size = Math.min(at.title[1], (width - 48) / (title.length * 0.69));
  const soft = { fill: '#FFFFFF', fillOpacity: 0.75, textAnchor: 'middle', ...drawnType(400, 100) } as const;
  return (
    <Svg ref={ref} width={shown} height={(shown * height) / width} viewBox={`0 0 ${width} ${height}`}>
      {scene === 'escudo' ? (
        <>
          <Rect width={width} height={height} fill={BLACK} />
          <G transform={`translate(-15 ${-at.back})`}>
            {TITLE_BACK.map(([fill, d]) => (
              <Path key={d} d={d} fill={fill} />
            ))}
          </G>
        </>
      ) : (
        <ImageScene
          scene={{ texture: scene, tone: 'negro' }}
          width={width}
          height={height}
          focus={{ x: middle, y: at.top + at.badge / 2, r: at.badge / 2 }}
        />
      )}
      <ImageBrand shape={shape} color="#FFFFFF" />
      <G transform={`translate(${middle - (x + w / 2) * scale} ${at.top - y * scale}) scale(${scale})`}>
        <BadgeDrawing level={level} />
      </G>
      <Text x={middle} y={at.lead[0]} fontSize={at.lead[1]} {...soft}>
        {lead}
      </Text>
      <Text x={middle} y={at.title[0]} fontSize={size} fill="#FFFFFF" textAnchor="middle" {...drawnType(650, 118)}>
        {title}
      </Text>
      <Text x={middle} y={at.note[0]} fontSize={at.note[1]} {...soft}>
        {note}
      </Text>
    </Svg>
  );
}

/** La muestra del fondo del escudo. Llena su caja. */
export function TitleBackSample() {
  return (
    <View style={{ position: 'absolute', inset: 0, backgroundColor: BLACK }}>
      <Svg width="100%" height="100%" viewBox="0 130 390 260" preserveAspectRatio="xMidYMid slice">
        {TITLE_BACK.map(([fill, d]) => (
          <Path key={d} d={d} fill={fill} />
        ))}
      </Svg>
    </View>
  );
}
