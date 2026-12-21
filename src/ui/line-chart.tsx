// Gráfica de líneas sencilla: un punto por sesión, separados por igual. Tocar cerca de un punto lo elige.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const HEIGHT = 180;
const PAD = 14;
/** Columna izquierda con el valor más alto y el más bajo. */
const GUTTER = 64;

export type ChartPoint = { value: number; label: string };

export function LineChart({
  points,
  selected,
  onSelect,
  format,
  label,
}: {
  points: ChartPoint[];
  selected: number | null;
  onSelect: (index: number) => void;
  /** Texto de un valor del eje (p. ej. "100 kg"). */
  format: (value: number) => string;
  /** Qué muestra, para el lector de pantalla. */
  label?: string;
}) {
  const c = useTheme();
  const t = useT();
  const [width, setWidth] = useState(0);

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  // Margen arriba y abajo para que la línea no toque los bordes; si todo es igual, ±5 %.
  const spread = rawMax - rawMin || Math.max(1, rawMax * 0.05);
  const min = rawMin - spread * 0.1;
  const max = rawMax + spread * 0.1;

  const x = (i: number) => (points.length === 1 ? width / 2 : PAD + (i * (width - 2 * PAD)) / (points.length - 1));
  const y = (v: number) => PAD + ((max - v) * (HEIGHT - 2 * PAD)) / (max - min);

  const nearest = (px: number) => {
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    return best;
  };

  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: GUTTER, height: HEIGHT }}>
          {[rawMax, rawMin].map((v, i) =>
            i === 1 && rawMin === rawMax ? null : (
              <Txt
                key={i}
                variant="small"
                numberOfLines={1}
                style={{ position: 'absolute', left: 0, right: space.xs, top: y(v) - 9, color: c.textFaint }}>
                {format(v)}
              </Txt>
            ),
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel={label ?? t.progress.exercise.chart}
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            onPress={(e) => points.length && onSelect(nearest(e.nativeEvent.locationX))}
            style={{ height: HEIGHT }}>
            {width > 0 ? (
              <Svg width={width} height={HEIGHT}>
                {[0.25, 0.5, 0.75].map((f) => (
                  <Line
                    key={f}
                    x1={0}
                    x2={width}
                    y1={PAD + f * (HEIGHT - 2 * PAD)}
                    y2={PAD + f * (HEIGHT - 2 * PAD)}
                    stroke={c.border}
                    strokeWidth={1}
                  />
                ))}
                {selected !== null && points[selected] ? (
                  <Line x1={x(selected)} x2={x(selected)} y1={0} y2={HEIGHT} stroke={c.textFaint} strokeWidth={1} />
                ) : null}
                {points.length > 1 ? (
                  <Polyline
                    points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')}
                    fill="none"
                    stroke={c.text}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                ) : null}
                {points.map((p, i) => (
                  <Circle
                    key={i}
                    cx={x(i)}
                    cy={y(p.value)}
                    r={i === selected ? 7 : 4}
                    fill={i === selected ? c.accent : c.text}
                    stroke={i === selected ? c.text : c.background}
                    strokeWidth={2}
                  />
                ))}
              </Svg>
            ) : null}
          </Pressable>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs, marginLeft: GUTTER }}>
        <Txt variant="small" style={{ color: c.textFaint }}>
          {points[0]?.label ?? ''}
        </Txt>
        <Txt variant="small" style={{ color: c.textFaint }}>
          {points.length > 1 ? points.at(-1)!.label : ''}
        </Txt>
      </View>
    </View>
  );
}
