// La imagen de un entreno o de un mes: el cuerpo con sus músculos encendidos y los datos debajo. Lo que se ve es lo que sale.
import type { Ref } from 'react';
import Svg, { ClipPath, Defs, G, LinearGradient, Rect, Stop, TSpan, Text } from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { FLAT_VIEW } from '@/domain/body-2d';
import {
  type Box,
  type GymBack,
  type GymImageText,
  bodyColorOn,
  bodyPart,
  focusOf,
  gymImageLayout,
  heightOf,
  tonesOf,
} from '@/domain/gym-image';
import type { Tone } from '@/domain/image-scenes';
import { BODY_TINTS, type BodyTint } from '@/domain/level-rewards';
import { IMAGE_SIZES, type ImageShape } from '@/domain/outing-image';
import { FlatDrawing } from '@/ui/body-flat';
import { COMPARE, OFF } from '@/ui/body-tones';
import { useFigure } from '@/ui/current-figure';
import { ImageScene } from '@/ui/image-scene';
import { ImageBrand, drawnType } from '@/ui/image-brand';
import { ImageLevel } from '@/ui/image-level';
import { previewWidth } from '@/ui/image-actions';
import type { Tones } from '@/ui/rank-colors';

/** El cuerpo en cada tono que se gana. */
export const FIGURE_TONES: Record<Tone, Tones> = {
  negro: { base: '#141517', light: '#232528', shade: '#08090A' },
  gris: { base: '#7C7F84', light: '#95989D', shade: '#63666B' },
  blanco: { base: '#E3E4E6', light: '#F8F8F9', shade: '#C2C4C8' },
};
/** Sin escoger ninguno: los músculos apagados según el tono del fondo. */
const PLAIN: Record<Tone, Tones> = {
  negro: { base: '#3A3C40', light: '#494C51', shade: '#2A2C2F' },
  gris: { base: '#3B3D40', light: '#4A4C50', shade: '#2C2D30' },
  blanco: OFF.light,
};

/** Gris sobre gris y blanco sobre blanco van más oscuros: si no, el cuerpo se pierde en el fondo. */
const SAME: Partial<Record<Tone, Tones>> = {
  gris: { base: '#64676C', light: '#787B81', shade: '#4C4F54' },
  blanco: PLAIN.blanco,
};
const plainOn = (back: GymBack, tone: Tone, figure: Tone | null): Tones => {
  if (figure) return (back !== 'transparente' && figure === tone && SAME[tone]) || FIGURE_TONES[figure];
  return back === 'transparente' ? COMPARE.light : PLAIN[tone];
};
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
/** Los tres tonos de un músculo, cada uno con su degradado. */
const TINTED: Tones = { base: 'url(#tint-base)', light: 'url(#tint-light)', shade: 'url(#tint-shade)' };

export function GymImage({
  ref,
  shape,
  text,
  muscles,
  textColor,
  tint,
  back,
  tone,
  figure,
  body,
  level,
}: {
  ref: Ref<Svg>;
  shape: ImageShape;
  text: GymImageText;
  muscles: Muscle[];
  textColor: string;
  tint: BodyTint | null;
  back: GymBack;
  tone: Tone;
  figure: Tone | null;
  /** Se ve el cuerpo. */
  body: boolean;
  /** Null: sin el nivel. */
  level: number | null;
}) {
  const { width, height } = IMAGE_SIZES[shape];
  const at = gymImageLayout(shape, text);
  const shown = previewWidth(shape);
  const soft = { fill: textColor, fillOpacity: 0.75, ...drawnType(400, 100) };
  const strong = { fill: textColor, ...drawnType(600, 110) };
  return (
    <Svg ref={ref} width={shown} height={(shown * height) / width} viewBox={`0 0 ${width} ${height}`}>
      {back === 'transparente' ? null : (
        <ImageScene scene={{ texture: back, tone }} width={width} height={height} focus={focusOf(at.body)} />
      )}
      {body ? (
        <Bodies
          box={at.body}
          muscles={muscles}
          color={bodyColorOn({ back, tone })}
          tint={tint}
          plain={plainOn(back, tone, figure)}
        />
      ) : null}
      <ImageBrand shape={shape} color={textColor} />
      {level === null ? null : <ImageLevel shape={shape} level={level} />}
      {text.kicker ? (
        <Text x={at.side} y={at.kickerY} fontSize={at.kickerSize} {...soft}>
          {text.kicker}
        </Text>
      ) : null}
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
function Bodies({
  box,
  muscles,
  color,
  tint,
  plain,
}: {
  box: Box;
  muscles: Muscle[];
  color: string;
  tint: BodyTint | null;
  plain: Tones;
}) {
  const { front, back } = useFigure();
  const part = PARTS[box.height < SHORT ? bodyPart(muscles) : 'todo'];
  const whole = FLAT_VIEW.width * 2 + APART;
  const scale = Math.min(box.height / part.height, box.width / whole);
  const left = box.x + (box.width - whole * scale) / 2;
  const top = box.y + (box.height - part.height * scale) / 2;
  const tones = tint ? TINTED : tonesOf(color);
  const [from, to] = BODY_TINTS[tint ?? 'azul'].map(tonesOf);
  const lit = heightOf([front, back], muscles);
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
        {(['base', 'light', 'shade'] as const).map((tone) => (
          <LinearGradient
            key={tone}
            id={`tint-${tone}`}
            x1={0}
            y1={lit.from}
            x2={0}
            y2={lit.to}
            gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={from[tone]} />
            <Stop offset={1} stopColor={to[tone]} />
          </LinearGradient>
        ))}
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
