// La imagen de una salida para compartir: el fondo, la línea del recorrido y los datos. Lo que se ve es lo que sale.
import type { Ref } from 'react';
import { Platform, type TextStyle } from 'react-native';
import Svg, { Defs, Image, LinearGradient, Polyline, Rect, Stop, Text } from 'react-native-svg';

import { statStarts } from '@/domain/outing-image';
import { MAP } from '@/map/provider';
import { FONT_FAMILY } from '@/theme';

/** La letra de la app dentro de un dibujo. En Android el grosor va aparte y esa pieza le pega lo demás detrás. */
function drawnType(weight: number, width: number) {
  if (Platform.OS === 'web')
    return {
      style: { fontFamily: FONT_FAMILY, fontVariationSettings: `'wght' ${weight}, 'wdth' ${width}` } as TextStyle,
    };
  return { fontFamily: FONT_FAMILY, fontWeight: weight, fontVariationSettings: `, 'wdth' ${width}` };
}

export function OutingImage({
  ref,
  width,
  height,
  shownWidth,
  background,
  mapUri,
  lines,
  lineColor,
  textColor,
  stats,
}: {
  ref: Ref<Svg>;
  width: number;
  height: number;
  /** El ancho en la pantalla. */
  shownWidth: number;
  /** Null deja el fondo transparente. */
  background: string | null;
  mapUri: string | null;
  lines: [number, number][][];
  lineColor: string;
  textColor: string;
  stats: { label: string; value: string }[];
}) {
  const starts = statStarts(
    stats.map((s) => s.value),
    width - 2 * SIDE,
  );
  const base = height - statsBottom(height);
  return (
    <Svg ref={ref} width={shownWidth} height={(shownWidth * height) / width} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0A0A0A" stopOpacity="0" />
          <Stop offset="0.3" stopColor="#0A0A0A" stopOpacity="0.88" />
          <Stop offset="1" stopColor="#0A0A0A" stopOpacity="0.96" />
        </LinearGradient>
      </Defs>
      {background ? <Rect width={width} height={height} fill={background} /> : null}
      {mapUri ? (
        <>
          <Image href={{ uri: mapUri }} width={width} height={height} preserveAspectRatio="none" />
          <Rect y={base - 90} width={width} height={height - base + 90} fill="url(#shade)" />
        </>
      ) : null}
      {lines.map((points, i) => (
        <Polyline
          key={i}
          points={points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke={lineColor}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {stats.map((s, i) => (
        <Text
          key={`l${s.label}`}
          x={SIDE + starts[i]}
          y={base - 22}
          fontSize={10}
          fill={textColor}
          fillOpacity={0.75}
          {...drawnType(500, 100)}>
          {s.label}
        </Text>
      ))}
      {stats.map((s, i) => (
        <Text key={`v${s.label}`} x={SIDE + starts[i]} y={base} fontSize={17} fill={textColor} {...drawnType(650, 108)}>
          {s.value}
        </Text>
      ))}
      {mapUri && MAP ? (
        <Text x={SIDE} y={height - 10} fontSize={7} fill="#FFFFFF" fillOpacity={0.6} {...drawnType(400, 100)}>
          {MAP.credit}
        </Text>
      ) : null}
    </Svg>
  );
}

const SIDE = 26;
/** En una historia, abajo van los botones de la red social: los datos quedan más arriba. */
const statsBottom = (height: number) => (height > 400 ? 92 : 30);

/** Lo que queda libre para el recorrido. */
export function routePad(height: number, withStats: boolean) {
  const tall = height > 400;
  const bottom = withStats ? statsBottom(height) + 56 : tall ? 90 : 36;
  return { top: tall ? 90 : 34, right: 40, bottom, left: 40 };
}
