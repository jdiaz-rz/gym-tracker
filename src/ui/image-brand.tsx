// La marca de la app en las imágenes que se comparten: el logo de un solo color y el nombre. Va siempre.
import { Platform, type TextStyle } from 'react-native';
import { G, Path, Text } from 'react-native-svg';

import { IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { FONT_FAMILY } from '@/theme';
import { APP_NAME } from '@/ui/logo';
import { LOGO_MONO } from '@/ui/logo-shapes';

/** La letra de la app dentro de un dibujo. En Android el grosor va aparte y esa pieza le pega lo demás detrás. */
export function drawnType(weight: number, width: number) {
  if (Platform.OS === 'web')
    return {
      style: { fontFamily: FONT_FAMILY, fontVariationSettings: `'wght' ${weight}, 'wdth' ${width}` } as TextStyle,
    };
  return { fontFamily: FONT_FAMILY, fontWeight: weight, fontVariationSettings: `, 'wdth' ${width}` };
}

const SIZE: Record<ImageShape, { logo: number; name: number; top: number; side: number }> = {
  historia: { logo: 26, name: 20, top: 20, side: 26 },
  cuadrada: { logo: 20, name: 15, top: 14, side: 20 },
};
/** Lo que ocupa el nombre, en partes de su letra. */
const NAME_WIDTH = 3.5;

/** Arriba a la derecha, del color de la letra. */
export function ImageBrand({ shape, color }: { shape: ImageShape; color: string }) {
  const { logo, name, top, side } = SIZE[shape];
  const x = IMAGE_SIZES[shape].width - side - name * NAME_WIDTH;
  return (
    <>
      <G transform={`translate(${x - logo - name * 0.3} ${top}) scale(${logo / 100})`}>
        <Path d={LOGO_MONO} fill={color} />
      </G>
      <Text x={x} y={top + logo / 2 + name * 0.36} fontSize={name} fill={color} {...drawnType(700, 112)}>
        {APP_NAME}
      </Text>
    </>
  );
}
