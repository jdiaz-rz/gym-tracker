// El emblema de un rango. Sin rango es un cuadro punteado, como en el diseño.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Rank } from '@/domain/ranks';
import { useTheme } from '@/theme';
import { RANK_EMBLEMS } from '@/ui/rank-emblems';

/** Va siempre junto al nombre del rango: por eso no se lee en voz alta. */
export function RankEmblem({ rank, size }: { rank: Rank | null; size: number }) {
  const c = useTheme();
  if (rank === null) {
    const side = Math.round(size * 0.65);
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            width: side,
            height: side,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: c.tone('#5A5A5A'),
            borderRadius: side * 0.27,
          }}
        />
      </View>
    );
  }
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {RANK_EMBLEMS[rank].map(([color, d]) => (
          // El borde del mismo color tapa las rendijas entre caras.
          <Path key={d} d={d} fill={color} stroke={color} strokeWidth={0.25} strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}
