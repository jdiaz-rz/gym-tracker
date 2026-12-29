// El nivel en las imágenes que se comparten, si se pide: la insignia y el título, arriba a la izquierda.
import { G, Text } from 'react-native-svg';

import type { ImageShape } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { useFigureSex } from '@/ui/current-figure';
import { drawnType } from '@/ui/image-brand';
import { BadgeDrawing, badgeBox } from '@/ui/level-badge';
import { titleOf } from '@/ui/level-names';

/** Queda a la misma altura que la marca y termina antes de donde empieza el cuerpo. */
const SIZE: Record<ImageShape, { badge: number; middle: number; side: number; text: number }> = {
  historia: { badge: 38, middle: 33, side: 26, text: 17 },
  cuadrada: { badge: 24, middle: 24, side: 20, text: 13 },
};

export function ImageLevel({ shape, color, level }: { shape: ImageShape; color: string; level: number }) {
  const t = useT();
  const sex = useFigureSex();
  const { badge, middle, side, text } = SIZE[shape];
  const [x, y, width, height] = badgeBox(level);
  const scale = badge / height;
  return (
    <>
      <G transform={`translate(${side - x * scale} ${middle - badge / 2 - y * scale}) scale(${scale})`}>
        <BadgeDrawing level={level} />
      </G>
      <Text
        x={side + width * scale + text * 0.45}
        y={middle + text * 0.36}
        fontSize={text}
        fill={color}
        {...drawnType(650, 108)}>
        {titleOf(level, t, sex) ?? t.level.name(level)}
      </Text>
    </>
  );
}
