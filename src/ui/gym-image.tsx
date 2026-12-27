// La imagen de un entreno o de un mes: el cuerpo con sus músculos encendidos y los datos debajo. Lo que se ve es lo que sale.
import type { Ref } from 'react';
import Svg, { ClipPath, Defs, G, Rect, TSpan, Text } from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { FLAT_VIEW } from '@/domain/body-2d';
import { type Box, type GymImageText, bodyPart, gymImageLayout, tonesOf } from '@/domain/gym-image';
import { IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { FlatDrawing } from '@/ui/body-flat';
import { COMPARE, OFF } from '@/ui/body-tones';
import { useFigure } from '@/ui/current-figure';
import { drawnType } from '@/ui/outing-image';
import { previewWidth } from '@/ui/image-actions';
import type { Tones } from '@/ui/rank-colors';

/** Con menos alto que esto se ve solo la mitad del cuerpo que se trabajó: entero quedaría diminuto. */
const SHORT = 190;
/** Hasta dónde llega cada mitad, en el cuadro del cuerpo. */
const PARTS = {
  todo: { y: FLAT_VIEW.y, height: FLAT_VIEW.height },
  arriba: { y: FLAT_VIEW.y, height: 216 },
  abajo: { y: 188, height: 228 },
} as const;
/** Lo que se separan los dos lados, en el cuadro del cuerpo. */
const APART = 26;

export function GymImage({
  ref,
  shape,
  text,
  muscles,
  textColor,
  bodyColor,
  clear,
}: {
  ref: Ref<Svg>;
  shape: ImageShape;
  text: GymImageText;
  muscles: Muscle[];
  textColor: string;
  bodyColor: string;
  /** Sin fondo: el cuerpo va en un gris más claro, que se distingue sobre una foto. */
  clear: boolean;
}) {
  const { width, height } = IMAGE_SIZES[shape];
  const at = gymImageLayout(shape, text);
  const shown = previewWidth(shape);
  const soft = { fill: textColor, fillOpacity: 0.75, ...drawnType(400, 100) };
  const strong = { fill: textColor, ...drawnType(600, 110) };
  return (
    <Svg ref={ref} width={shown} height={(shown * height) / width} viewBox={`0 0 ${width} ${height}`}>
      {clear ? null : <Rect width={width} height={height} fill="#0A0A0A" />}
      <Bodies box={at.body} muscles={muscles} color={bodyColor} plain={clear ? COMPARE.light : OFF.dark} />
      <Text x={at.side} y={at.kickerY} fontSize={at.kickerSize} {...soft}>
        {text.kicker}
      </Text>
      {text.title ? (
        <Text x={at.side - 1} y={at.titleY} fontSize={at.titleSize} fill={textColor} {...drawnType(650, 116)}>
          {text.title}
        </Text>
      ) : null}
      {text.big ? (
        <Text x={at.side - 2} y={at.titleY} fontSize={at.bigSize} fill={textColor} {...drawnType(650, 116)}>
          {text.big.amount}
          <TSpan dx={at.unit * 0.4} fontSize={at.unit}>
            {text.big.unit}
          </TSpan>
        </Text>
      ) : null}
      {text.note ? (
        <Text x={at.side} y={at.noteY} fontSize={at.noteSize} {...strong}>
          {text.note}
        </Text>
      ) : null}
      {text.linesTitle ? (
        <Text x={at.side} y={at.linesTitleY} fontSize={at.linesTitle} {...soft}>
          {text.linesTitle}
        </Text>
      ) : null}
      {at.lines.map((l, i) => (
        <Text
          key={`n${i}`}
          x={at.side}
          y={l.y}
          fontSize={at.line}
          fill={textColor}
          {...drawnType(l.strong ? 650 : 500, 100)}>
          {l.name}
        </Text>
      ))}
      {at.lines.map((l, i) =>
        l.value ? (
          <Text key={`v${i}`} x={at.right} y={l.y} fontSize={at.line} textAnchor="end" {...strong}>
            {l.value}
          </Text>
        ) : null,
      )}
      {text.stats.map((s, i) => (
        <Text key={`l${s.label}`} x={at.stats.starts[i]} y={at.stats.labelY} fontSize={at.stats.label} {...soft}>
          {s.label}
        </Text>
      ))}
      {text.stats.map((s, i) => (
        <Text key={`s${s.label}`} x={at.stats.starts[i]} y={at.stats.valueY} fontSize={at.stats.value} {...strong}>
          {s.value}
        </Text>
      ))}
    </Svg>
  );
}

/** El cuerpo de frente y de espalda, lo más grande que quepa y centrado. */
function Bodies({ box, muscles, color, plain }: { box: Box; muscles: Muscle[]; color: string; plain: Tones }) {
  const { front, back } = useFigure();
  const part = PARTS[box.height < SHORT ? bodyPart(muscles) : 'todo'];
  const whole = FLAT_VIEW.width * 2 + APART;
  const scale = Math.min(box.height / part.height, box.width / whole);
  const left = box.x + (box.width - whole * scale) / 2;
  const top = box.y + (box.height - part.height * scale) / 2;
  const tones = tonesOf(color);
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, muscles.includes(m) ? tones : plain])) as Record<
    Muscle,
    Tones
  >;
  if (scale <= 0.05) return null;
  return (
    <>
      <Defs>
        <ClipPath id="bodyPart">
          <Rect x={box.x} y={top} width={box.width} height={part.height * scale} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#bodyPart)">
        {[front, back].map((side, i) => (
          <G
            key={i}
            transform={`translate(${left + i * (FLAT_VIEW.width + APART) * scale - FLAT_VIEW.x * scale} ${top - part.y * scale}) scale(${scale})`}>
            <FlatDrawing drawing={side} colors={colors} plain={plain} selected={null} />
          </G>
        ))}
      </G>
    </>
  );
}
