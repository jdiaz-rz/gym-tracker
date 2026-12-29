// La imagen de un título nuevo para compartir: la insignia, el nombre y la marca de la app.
import type { Ref } from 'react';
import Svg, { G, Path, Rect, Text } from 'react-native-svg';

import { IMAGE_SIZES } from '@/domain/outing-image';
import { previewWidth } from '@/ui/image-actions';
import { ImageBrand, drawnType } from '@/ui/image-brand';
import { ShieldFaces, frameBox } from '@/ui/shield';

const SHIELD = 250;

/** Las dos caras oscuras que van detrás, en un cuadro de 390 × 844. */
export const TITLE_BACK = [
  ['#1A0B0B', 'M195 90L470 230 420 560 195 700-30 560-80 230z'],
  ['#260D0D', 'M195 150L400 250 366 520 195 630 24 520-10 250z'],
] as const;

export function TitleImage({
  ref,
  level,
  frame,
  lead,
  title,
  note,
}: {
  ref: Ref<Svg>;
  level: number;
  frame: number;
  lead: string;
  title: string;
  note: string;
}) {
  const { width, height } = IMAGE_SIZES.historia;
  const shown = previewWidth('historia');
  const [x, y, w, h] = frameBox(frame);
  const scale = SHIELD / h;
  const middle = width / 2;
  // Las palabras largas («Unstoppable») se achican para no salirse.
  const size = Math.min(52, (width - 48) / (title.length * 0.69));
  return (
    <Svg ref={ref} width={shown} height={(shown * height) / width} viewBox={`0 0 ${width} ${height}`}>
      <Rect width={width} height={height} fill="#0A0A0A" />
      <G transform={`translate(-15 -60) scale(${width / 360})`}>
        {TITLE_BACK.map(([fill, d]) => (
          <Path key={d} d={d} fill={fill} />
        ))}
      </G>
      <ImageBrand shape="historia" color="#FFFFFF" />
      <G transform={`translate(${middle - (x + w / 2) * scale} ${92 - y * scale}) scale(${scale})`}>
        <ShieldFaces frame={frame} />
        <Text x={50} y={62.5} fontSize={32} fill="#FFFFFF" textAnchor="middle" {...drawnType(700, 118)}>
          {String(level)}
        </Text>
      </G>
      <Text
        x={middle}
        y={418}
        fontSize={20}
        fill="#FFFFFF"
        fillOpacity={0.75}
        textAnchor="middle"
        {...drawnType(400, 100)}>
        {lead}
      </Text>
      <Text
        x={middle}
        y={418 + size * 1.15}
        fontSize={size}
        fill="#FFFFFF"
        textAnchor="middle"
        {...drawnType(650, 118)}>
        {title}
      </Text>
      <Text
        x={middle}
        y={512}
        fontSize={15}
        fill="#FFFFFF"
        fillOpacity={0.75}
        textAnchor="middle"
        {...drawnType(400, 100)}>
        {note}
      </Text>
    </Svg>
  );
}
