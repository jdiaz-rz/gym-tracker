// Una línea pequeña con las últimas sesiones: para ver de un vistazo si sube. Con una sola sesión no hay línea.
import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { useTheme } from '@/theme';

const SIZE = { width: 60, height: 28 };
const PAD = 5;
/** Con más puntos la línea se apelmaza. */
const LAST = 8;

export function TrendLine({ values }: { values: number[] }) {
  const c = useTheme();
  const shown = values.slice(-LAST);
  if (shown.length < 2) return null;
  const [low, high] = [Math.min(...shown), Math.max(...shown)];
  const spots = shown.map((v, i) => ({
    x: PAD + (i * (SIZE.width - 2 * PAD)) / (shown.length - 1),
    y: high === low ? SIZE.height / 2 : SIZE.height - PAD - ((v - low) / (high - low)) * (SIZE.height - 2 * PAD),
  }));
  const end = spots[spots.length - 1];
  return (
    <View style={{ pointerEvents: 'none' }}>
      <Svg {...SIZE}>
        <Polyline
          points={spots.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={c.text}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={end.x} cy={end.y} r={4} fill={c.accentBright} />
      </Svg>
    </View>
  );
}
