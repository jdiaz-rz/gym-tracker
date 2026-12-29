// La línea de una medida del cuerpo: con pocas fechas, cada punto con su valor y su día; con muchas, la gráfica de siempre.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { type Measure, cmNumber, shortDay } from '@/domain/body-log';
import { dayMonth } from '@/domain/logging';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { LineChart } from '@/ui/line-chart';
import { Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';

/** Más que estas y los textos se montan. */
const FEW = 5;
const TOP = 34;
const FLOOR = 132;
const HEIGHT = 170;

/** La altura de cada valor: el más alto arriba; si todos son iguales, por la mitad. */
function heights(values: number[], top: number, floor: number): number[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values.map((v) => (max === min ? (top + floor) / 2 : top + ((max - v) * (floor - top)) / (max - min)));
}

export function MeasureChart({
  name,
  list,
  selected,
  onSelect,
}: {
  name: string;
  list: Measure[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  const c = useTheme();
  const t = useT();
  const today = useToday();
  const [width, setWidth] = useState(0);
  if (list.length > FEW)
    return (
      <LineChart
        points={list.map((m) => ({ value: m.cm, label: shortDay(m.date, today, t) }))}
        selected={selected}
        onSelect={onSelect}
        format={(cm) => `${cmNumber(cm, t)} cm`}
        label={name}
      />
    );
  const column = width / list.length;
  const x = (i: number) => column * (i + 0.5);
  const y = heights(
    list.map((m) => m.cm),
    TOP,
    FLOOR,
  );
  return (
    <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          <Svg width={width} height={HEIGHT} style={{ position: 'absolute' }}>
            <Polyline
              points={y.map((at, i) => `${x(i)},${at}`).join(' ')}
              fill="none"
              stroke={c.text}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            {y.map((at, i) => (
              <Circle
                key={i}
                cx={x(i)}
                cy={at}
                r={i === selected ? 6 : 4.5}
                fill={i === selected ? c.accentBright : c.text}
              />
            ))}
          </Svg>
          <View style={{ flexDirection: 'row' }}>
            {list.map((m, i) => (
              <Pressable
                key={m.date}
                accessibilityRole="button"
                accessibilityLabel={`${cmNumber(m.cm, t)} cm, ${shortDay(m.date, today, t)}`}
                accessibilityState={{ selected: i === selected }}
                onPress={() => onSelect(i)}
                style={{ width: column, height: HEIGHT, alignItems: 'center' }}>
                <Txt variant="small" style={{ position: 'absolute', top: y[i] - 30, fontWeight: '600' }}>
                  {cmNumber(m.cm, t)}
                </Txt>
                <Txt
                  variant="small"
                  muted={i !== selected}
                  numberOfLines={1}
                  style={{ position: 'absolute', bottom: 0, fontSize: 13 }}>
                  {dayMonth(m.date, t)}
                </Txt>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

const SPARK = { width: 58, height: 32, points: 12 };

/** La misma línea en pequeño, para ver hacia dónde va sin abrirla. */
export function Spark({ list }: { list: Measure[] }) {
  const c = useTheme();
  const last = list.slice(-SPARK.points);
  const y = heights(
    last.map((m) => m.cm),
    5,
    SPARK.height - 5,
  );
  const x = (i: number) => 2 + (i * (SPARK.width - 8)) / (last.length - 1);
  return (
    <Svg width={SPARK.width} height={SPARK.height}>
      <Polyline
        points={y.map((at, i) => `${x(i)},${at}`).join(' ')}
        fill="none"
        stroke={c.text}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={x(last.length - 1)} cy={y.at(-1)} r={4.5} fill={c.accentBright} />
    </Svg>
  );
}
