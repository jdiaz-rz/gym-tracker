// Una línea pequeña con las últimas sesiones: para ver de un vistazo si sube. Con una sola sesión, solo el punto.
import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { useTheme } from '@/theme';

const SIZE = { width: 60, height: 28 };
const PAD = 5;
/** Con más puntos la línea se apelmaza: son unas 6 semanas a dos o tres veces por semana. */
const LAST = 16;

/** `way`: con 1 (mejora) la línea va en blanco y el punto en rojo; igual, bajando o sin comparar (null), apagados. */
export function TrendLine({ values, way = 1 }: { values: number[]; way?: 1 | 0 | -1 | null }) {
  const c = useTheme();
  const shown = values.slice(-LAST);
  if (!shown.length) return null;
  const [low, high] = [Math.min(...shown), Math.max(...shown)];
  const spots = shown.map((v, i) => ({
    x: shown.length === 1 ? SIZE.width - PAD : PAD + (i * (SIZE.width - 2 * PAD)) / (shown.length - 1),
    y: high === low ? SIZE.height / 2 : SIZE.height - PAD - ((v - low) / (high - low)) * (SIZE.height - 2 * PAD),
  }));
  const end = spots[spots.length - 1];
  return (
    <View style={{ pointerEvents: 'none' }}>
      <Svg {...SIZE}>
        <Polyline
          points={spots.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={way === 1 ? c.text : c.textFaint}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={end.x} cy={end.y} r={4} fill={way === 1 ? c.accentBright : way === 0 ? c.warning : c.textMuted} />
      </Svg>
    </View>
  );
}
