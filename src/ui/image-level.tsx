// El nivel en las imágenes que se comparten, si se pide: la insignia con su número, arriba a la izquierda.
import { G } from 'react-native-svg';

import type { ImageShape } from '@/domain/outing-image';
import { BadgeDrawing, badgeBox } from '@/ui/level-badge';

/** Empieza a la altura de la marca y termina antes de donde empieza el cuerpo. */
const SIZE: Record<ImageShape, { badge: number; top: number; side: number }> = {
  historia: { badge: 64, top: 18, side: 24 },
  cuadrada: { badge: 42, top: 12, side: 18 },
};

export function ImageLevel({ shape, level }: { shape: ImageShape; level: number }) {
  const { badge, top, side } = SIZE[shape];
  const [x, y, , height] = badgeBox(level);
  const scale = badge / height;
  return (
    <G transform={`translate(${side - x * scale} ${top - y * scale}) scale(${scale})`}>
      <BadgeDrawing level={level} />
    </G>
  );
}
