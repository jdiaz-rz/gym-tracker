// Un disco de pesas facetado con su número, para elegir entre kilos y libras.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { WeightUnit } from '@/domain/units';
import { Txt } from '@/ui/primitives';

const SIZE = 116;
/** De la cara de arriba, en el sentido del reloj. */
const FACES = [
  'M32 6.6L68 6.6L54.6 38.9L45.4 38.9Z',
  'M68 6.6L93.4 32L61.1 45.4L54.6 38.9Z',
  'M93.4 32L93.4 68L61.1 54.6L61.1 45.4Z',
  'M93.4 68L68 93.4L54.6 61.1L61.1 54.6Z',
  'M68 93.4L32 93.4L45.4 61.1L54.6 61.1Z',
  'M32 93.4L6.6 68L38.9 54.6L45.4 61.1Z',
  'M6.6 68L6.6 32L38.9 45.4L38.9 54.6Z',
  'M6.6 32L32 6.6L45.4 38.9L38.9 45.4Z',
];
/** De la más clara a la más oscura. */
const SHADES = {
  kg: ['#C22A2A', '#A82222', '#8E1A1A', '#761414'],
  lb: ['#8A8A8A', '#757575', '#626262', '#525252'],
} as const;
const LIGHT = [0, 0, 1, 2, 3, 3, 2, 1];
const NUMBER = { kg: '20', lb: '45' } as const;

export function UnitDisc({ unit }: { unit: WeightUnit }) {
  return (
    <View style={{ width: SIZE, height: SIZE, pointerEvents: 'none' }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
        {FACES.map((d, i) => {
          const color = SHADES[unit][LIGHT[i]];
          return <Path key={d} d={d} fill={color} stroke={color} strokeWidth={0.35} />;
        })}
      </Svg>
      <Txt
        variant="heading"
        allowFontScaling={false}
        style={{
          fontSize: 17,
          lineHeight: 20,
          fontWeight: '700',
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 13,
          textAlign: 'center',
        }}>
        {NUMBER[unit]}
      </Txt>
    </View>
  );
}
