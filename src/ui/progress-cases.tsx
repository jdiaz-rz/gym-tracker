// Piezas de la página «Progreso» para los casos que no son «subir de peso»: la primera vez, la máquina asistida y el
// cuerpo con lastre.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import type { ChartPoint } from '@/ui/line-chart';
import { Card, Txt } from '@/ui/primitives';

const AXIS = { fontSize: 13, lineHeight: 18 };

/** Una sola sesión: el punto de partida y el hueco donde irá la próxima. */
export function StartPoint({ value, date }: { value: string; date: string }) {
  const c = useTheme();
  const t = useT();
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Txt variant="heading">{value}</Txt>
        <Txt variant="small" muted>
          {t.progress.exercise.nextTime}
        </Txt>
      </View>
      <View style={{ height: 78, marginTop: space.xs }} accessibilityElementsHidden>
        <View
          style={{ position: 'absolute', left: 22, top: 12, bottom: 0, width: 1, backgroundColor: c.tone('#6B6B6B') }}
        />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: c.border }} />
        <Svg width="100%" height={24}>
          <Line
            x1={34}
            x2="86%"
            y1={12}
            y2={12}
            stroke={c.tone('#7A7A7A')}
            strokeWidth={2.2}
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <Circle cx={22} cy={12} r={10} fill={c.accentBright} stroke={c.text} strokeWidth={2.4} />
          <Circle cx="90%" cy={12} r={10} fill="none" stroke={c.textFaint} strokeWidth={2} strokeDasharray="3 4" />
        </Svg>
      </View>
      <Txt muted style={[AXIS, { marginTop: space.sm }]}>
        {date}
      </Txt>
    </View>
  );
}

const TOP = 16;
const FLOOR = 172;
const HEIGHT = 184;
const PAD = 12;
const GUTTER = 60;

/** Máquina asistida: la ayuda baja hacia «Sin ayuda». En rojo, la que ya se quitó; en gris, la que queda. */
export function HelpChart({
  points,
  selected,
  onSelect,
  format,
}: {
  points: ChartPoint[];
  selected: number;
  onSelect: (index: number) => void;
  format: (value: number) => string;
}) {
  const c = useTheme();
  const t = useT();
  const a = t.assisted;
  const [width, setWidth] = useState(0);
  const max = Math.max(...points.map((p) => p.value), 1e-9);
  const step = points.length > 1 ? (width - 2 * PAD) / (points.length - 1) : 0;
  const x = (i: number) => PAD + i * step;
  const y = (v: number) => FLOOR - (v / max) * (FLOOR - TOP);
  const line = points.map((p, i) => `${x(i)} ${y(p.value)}`).join('L');
  const end = x(points.length - 1);
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: GUTTER, height: HEIGHT }}>
          <Txt muted numberOfLines={1} style={[AXIS, { position: 'absolute', top: TOP - 9 }]}>
            {format(max)}
          </Txt>
          <Txt style={[AXIS, { position: 'absolute', top: FLOOR - 18, width: 48, color: c.textSoft }]}>{a.none}</Txt>
        </View>
        <Pressable
          accessibilityRole="adjustable"
          accessibilityLabel={t.progress.exercise.chart}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onPress={(e) =>
            onSelect(Math.min(points.length - 1, Math.max(0, Math.round((e.nativeEvent.locationX - PAD) / step))))
          }
          style={{ flex: 1, height: HEIGHT }}>
          {width > 0 ? (
            <Svg width={width} height={HEIGHT}>
              {[0, 1, 2, 3].map((i) => (
                <Line
                  key={i}
                  x1={0}
                  x2={width}
                  y1={TOP + (i * (FLOOR - TOP)) / 4}
                  y2={TOP + (i * (FLOOR - TOP)) / 4}
                  stroke={c.tone('#262626')}
                />
              ))}
              <Path d={`M${x(0)} ${TOP}L${line}L${end} ${TOP}Z`} fill={c.accent} fillOpacity={0.75} />
              <Path d={`M${x(0)} ${FLOOR}L${line}L${end} ${FLOOR}Z`} fill={c.tone('#242424')} />
              <Line x1={0} x2={width} y1={FLOOR} y2={FLOOR} stroke={c.text} strokeWidth={1.5} strokeDasharray="4 4" />
              <Line x1={x(selected)} x2={x(selected)} y1={0} y2={FLOOR} stroke={c.textFaint} />
              <Path d={`M${line}`} fill="none" stroke={c.text} strokeWidth={2.2} strokeLinejoin="round" />
              {points.map((p, i) => (
                <Circle
                  key={i}
                  cx={x(i)}
                  cy={y(p.value)}
                  r={i === selected ? 8 : 4}
                  fill={i === selected ? c.accentBright : c.text}
                  stroke={c.text}
                  strokeWidth={2}
                />
              ))}
            </Svg>
          ) : null}
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginLeft: GUTTER }}>
        <Txt muted style={AXIS}>
          {points[0].label}
        </Txt>
        <Txt muted style={AXIS}>
          {points.at(-1)!.label}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, marginTop: space.md }}>
        <Mark color={c.accent} text={a.removed} />
        <Mark color={c.tone('#4A4A4A')} text={a.remaining} />
      </View>
    </View>
  );
}

function Mark({ color, text }: { color: string; text: string }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: color }} />
      <Txt variant="small" style={{ color: c.textSoft }}>
        {text}
      </Txt>
    </View>
  );
}

/** Con lastre: cuánto de lo que se mueve es el cuerpo y cuánto es lo agregado. */
export function BodyShare({
  bodyKg,
  addedKg,
  format,
}: {
  bodyKg: number;
  addedKg: number;
  format: (kg: number) => string;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: 3, height: 14 }}>
        <View style={{ flex: bodyKg, borderRadius: 7, backgroundColor: c.tone('#5A5A5A') }} />
        {addedKg > 0 ? (
          <View style={{ flex: Math.max(addedKg, bodyKg / 50), borderRadius: 7, backgroundColor: c.accentBright }} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {t.added.yourBody(format(bodyKg))}
        </Txt>
        <Txt variant="small" style={{ fontWeight: '600' }}>
          {addedKg > 0 ? t.added.onlyAdded(format(addedKg)) : t.added.none}
        </Txt>
      </View>
    </View>
  );
}

/** Una de las dos marcas que van bajo la gráfica: qué es, cuánto y cuándo. */
export function StatBox({ label, value, soft, note }: { label: string; value: string; soft?: string; note: string }) {
  const c = useTheme();
  return (
    <Card inset style={{ flex: 1, padding: space.lg, gap: space.xs }}>
      <Txt variant="label" muted>
        {label}
      </Txt>
      <Txt variant="heading" style={{ fontSize: 22, lineHeight: 27 }}>
        {value}
      </Txt>
      {soft ? (
        <Txt variant="small" style={{ color: c.textSoft }}>
          {soft}
        </Txt>
      ) : null}
      <Txt variant="small" muted>
        {note}
      </Txt>
    </Card>
  );
}
