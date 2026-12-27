// Gráfica de líneas sencilla: un punto por sesión, separados por igual. Tocar cerca de un punto lo elige.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const HEIGHT = 154;
/** Alto y bajo de la línea, y las rayas que la acompañan. */
const TOP = 14;
const FLOOR = 140;
const RULES = [TOP, 56, 98, FLOOR];
const PAD = 14;
/** Columna izquierda con el valor más alto y el más bajo. */
const GUTTER = 60;

const AXIS = { fontSize: 13, lineHeight: 18 };

export type ChartPoint = { value: number; label: string };

export function LineChart({
  points,
  selected,
  onSelect,
  format,
  label,
  flatFrom,
}: {
  points: ChartPoint[];
  selected: number | null;
  onSelect: (index: number) => void;
  /** Texto de un valor del eje (p. ej. "100 kg"). */
  format: (value: number) => string;
  /** Qué muestra, para el lector de pantalla. */
  label?: string;
  /** Desde este punto no se ha mejorado: ese tramo va en amarillo. */
  flatFrom?: number;
}) {
  const c = useTheme();
  const t = useT();
  const [width, setWidth] = useState(0);

  const values = points.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const x = (i: number) => (points.length === 1 ? width / 2 : PAD + (i * (width - 2 * PAD)) / (points.length - 1));
  // El más alto arriba y el más bajo abajo; si todos son iguales, por la mitad.
  const y = (v: number) =>
    rawMax === rawMin ? (TOP + FLOOR) / 2 : TOP + ((rawMax - v) * (FLOOR - TOP)) / (rawMax - rawMin);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`);

  // Con muchos puntos, más pequeños: pegados se verían como una raya gruesa.
  const dot = points.length > 14 ? 2.5 : 4;

  const isFlat = (i: number) => flatFrom !== undefined && i >= flatFrom;
  const colorOf = (i: number) => (isFlat(i) ? c.warning : c.text);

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
                muted
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[AXIS, { position: 'absolute', left: 0, right: space.xs, top: y(v) - 9 }]}>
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
                {RULES.map((r) => (
                  <Line key={r} x1={0} x2={width} y1={r} y2={r} stroke={c.tone('#262626')} strokeWidth={1} />
                ))}
                {flatFrom === undefined ? null : (
                  <Rect
                    x={Math.max(0, x(flatFrom) - PAD)}
                    y={0}
                    width={width - Math.max(0, x(flatFrom) - PAD)}
                    height={HEIGHT}
                    rx={10}
                    fill={c.warning}
                    fillOpacity={0.14}
                  />
                )}
                {points.length > 1 && flatFrom === undefined ? (
                  <Path
                    d={`M${x(0)} ${FLOOR}L${line.join('L')}L${x(points.length - 1)} ${FLOOR}Z`}
                    fill={c.accent}
                    fillOpacity={0.28}
                  />
                ) : null}
                {selected !== null && points[selected] ? (
                  <Line x1={x(selected)} x2={x(selected)} y1={0} y2={HEIGHT} stroke={c.textFaint} strokeWidth={1} />
                ) : null}
                {points.length > 1 ? (
                  <Polyline
                    points={line.join(' ')}
                    fill="none"
                    stroke={c.text}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                ) : null}
                {flatFrom === undefined ? null : (
                  <Polyline
                    points={line.slice(flatFrom).join(' ')}
                    fill="none"
                    stroke={c.warning}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                )}
                {points.map((p, i) => (
                  <Circle
                    key={i}
                    cx={x(i)}
                    cy={y(p.value)}
                    r={i === selected ? 8 : dot}
                    fill={i === selected && !isFlat(i) ? c.accentBright : colorOf(i)}
                    stroke={colorOf(i)}
                    strokeWidth={2}
                  />
                ))}
              </Svg>
            ) : null}
          </Pressable>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs, marginLeft: GUTTER }}>
        <Txt muted style={AXIS}>
          {points[0]?.label ?? ''}
        </Txt>
        <Txt muted style={AXIS}>
          {points.length > 1 ? points.at(-1)!.label : ''}
        </Txt>
      </View>
    </View>
  );
}
