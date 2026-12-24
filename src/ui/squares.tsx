// Los cuadros grises que se ven detrás de una imagen transparente. No hacen parte de ella.
import { View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

export function Squares({ width, height }: { width: number; height: number }) {
  return (
    <View style={{ position: 'absolute' }}>
      <Svg width={width} height={height}>
        <Defs>
          <Pattern id="squares" width={20} height={20} patternUnits="userSpaceOnUse">
            <Rect width={20} height={20} fill="#3A3A3A" />
            <Rect width={10} height={10} fill="#4A4A4A" />
            <Rect x={10} y={10} width={10} height={10} fill="#4A4A4A" />
          </Pattern>
        </Defs>
        <Rect width={width} height={height} fill="url(#squares)" />
      </Svg>
    </View>
  );
}
