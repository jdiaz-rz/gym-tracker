// La imagen de una salida para compartir: el fondo, la línea del recorrido y los datos. Lo que se ve es lo que sale.
import type { Ref } from 'react';
import Svg, { Defs, Image, LinearGradient, Polyline, Rect, Stop, TSpan, Text } from 'react-native-svg';

import { IMAGE_SIZES, type ImageShape, imageText } from '@/domain/outing-image';
import { MAP } from '@/map/provider';
import { ImageScene } from '@/ui/image-scene';
import { ImageBrand, drawnType } from '@/ui/image-brand';
import { ImageLevel } from '@/ui/image-level';

/** Hasta dónde se aclara u oscurece el mapa detrás de la marca. */
const BRAND_SHADE = 84;

export function OutingImage({
  ref,
  shape,
  shownWidth,
  background,
  mapUri,
  lightMap,
  lines,
  lineColor,
  textColor,
  distance,
  stats,
  level,
}: {
  ref: Ref<Svg>;
  shape: ImageShape;
  /** El ancho en la pantalla. */
  shownWidth: number;
  /** Null deja el fondo transparente. */
  background: string | null;
  mapUri: string | null;
  lightMap: boolean;
  lines: { gap: boolean; points: [number, number][] }[];
  lineColor: string;
  textColor: string;
  /** «5,47 km», en grande; null si se quitó. */
  distance: string | null;
  stats: { label: string; value: string }[];
  /** Null: sin el nivel. */
  level: number | null;
}) {
  const { width, height } = IMAGE_SIZES[shape];
  const at = imageText(
    shape,
    distance,
    stats.map((s) => s.value),
  );
  const [amount, unit] = distance?.split(' ') ?? [];
  const shade = lightMap ? '#F9F9F9' : '#0A0A0A';
  const credit = shape === 'historia' ? 9.5 : 7.5;
  return (
    <Svg ref={ref} width={shownWidth} height={(shownWidth * height) / width} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade} stopOpacity="0" />
          <Stop offset="0.65" stopColor={shade} stopOpacity="0.96" />
          <Stop offset="1" stopColor={shade} stopOpacity="0.96" />
        </LinearGradient>
        <LinearGradient id="brandShade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade} stopOpacity="0.9" />
          <Stop offset="1" stopColor={shade} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {background && !mapUri ? (
        <ImageScene
          scene={{ texture: 'angulos', tone: lightMap ? 'blanco' : 'negro' }}
          width={width}
          height={height}
          focus={{ x: width / 2, y: height * 0.36, r: width * 0.42 }}
        />
      ) : null}
      {mapUri ? (
        <>
          <Image href={{ uri: mapUri }} width={width} height={height} preserveAspectRatio="none" />
          <Rect y={height * 0.42} width={width} height={height * 0.58} fill="url(#shade)" />
          <Rect width={width} height={BRAND_SHADE} fill="url(#brandShade)" />
        </>
      ) : null}
      {lines.map(({ gap, points }, i) => (
        <Polyline
          key={i}
          points={points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke={lineColor}
          strokeWidth={shape === 'historia' ? 6.5 : 4.8}
          // Donde el GPS no dio puntos.
          strokeDasharray={gap ? '9 11' : undefined}
          strokeLinecap={gap ? 'butt' : 'round'}
          strokeLinejoin="round"
        />
      ))}
      <ImageBrand shape={shape} color={textColor} />
      {level === null ? null : <ImageLevel shape={shape} color={textColor} level={level} />}
      {amount ? (
        <Text x={at.side - 2} y={at.bigY} fontSize={at.big} fill={textColor} {...drawnType(650, 116)}>
          {amount}
          <TSpan dx={at.unit * 0.3} fontSize={at.unit}>
            {unit}
          </TSpan>
        </Text>
      ) : null}
      {stats.map((s, i) => (
        <Text
          key={`l${s.label}`}
          x={at.starts[i]}
          y={at.labelY}
          fontSize={at.label}
          fill={textColor}
          fillOpacity={0.75}
          {...drawnType(400, 100)}>
          {s.label}
        </Text>
      ))}
      {stats.map((s, i) => (
        <Text
          key={`v${s.label}`}
          x={at.starts[i]}
          y={at.valueY}
          fontSize={at.value}
          fill={textColor}
          {...drawnType(600, 110)}>
          {s.value}
        </Text>
      ))}
      {mapUri && MAP ? (
        <Text
          x={at.side}
          y={height - credit * 1.4}
          fontSize={credit}
          fill={lightMap ? '#111111' : '#FFFFFF'}
          fillOpacity={0.6}
          {...drawnType(400, 100)}>
          {MAP.credit}
        </Text>
      ) : null}
    </Svg>
  );
}

/** Lo que queda libre para el recorrido, encima de los datos. */
export function routePad(shape: ImageShape, distance: string | null, values: string[]) {
  const { height } = IMAGE_SIZES[shape];
  const tall = shape === 'historia';
  const bottom = height - imageText(shape, distance, values).top + (tall ? 40 : 18);
  return { top: tall ? 64 : 46, right: 44, bottom, left: 44 };
}
