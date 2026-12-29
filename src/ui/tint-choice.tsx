// Los colores del cuerpo de la imagen: el de los músculos trabajados y el tono del resto. Con candado los que faltan ganar.
import { type ReactNode, useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { BODY_TINTS, type BodyTint, REWARDS } from '@/domain/level-rewards';
import type { Tone } from '@/domain/image-scenes';
import { useT } from '@/i18n';
import { touch, useTheme } from '@/theme';
import { FIGURE_TONES } from '@/ui/gym-image';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

/** La muestra de un degradado. */
export function TintDot({ tint, size }: { tint: BodyTint; size: number }) {
  // En la web los degradados de todos los dibujos comparten nombres.
  const id = `t${useId().replace(/\W/g, '')}`;
  const [from, to] = BODY_TINTS[tint];
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      <Defs>
        <LinearGradient id={id} x1={0} y1={0} x2={0} y2={10} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor={from} />
          <Stop offset={1} stopColor={to} />
        </LinearGradient>
      </Defs>
      <Circle cx={5} cy={5} r={5} fill={`url(#${id})`} />
    </Svg>
  );
}

/** La muestra de un tono del cuerpo, con sus tres caras. */
export function FigureDot({ tone, size }: { tone: Tone; size: number }) {
  const id = `f${useId().replace(/\W/g, '')}`;
  const { base, light, shade } = FIGURE_TONES[tone];
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      <Defs>
        <ClipPath id={id}>
          <Circle cx={5} cy={5} r={5} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <Rect width={10} height={10} fill={base} />
        <Path d="M0 0H10L4 5.5L0 4Z" fill={light} />
        <Path d="M10 0V10H3L4 5.5Z" fill={shade} />
      </G>
    </Svg>
  );
}

const SIZE = touch - 12;
type Option<T> = { value: T; from: number; name: string; dot: ReactNode };

/** Una fila de círculos para escoger uno. */
function Dots<T>({
  options,
  level,
  value,
  onChange,
}: {
  options: Option<T>[];
  level: number;
  value: T;
  onChange: (value: T) => void;
}) {
  const c = useTheme();
  const k = useT().level;
  return (
    <View style={{ flexDirection: 'row' }}>
      {options.map(({ value: option, from, name, dot }) => {
        const locked = from > level;
        const on = option === value;
        return (
          <Pressable
            key={String(option)}
            accessibilityRole="button"
            accessibilityLabel={locked ? k.locked(name, from) : name}
            accessibilityState={{ selected: on, disabled: locked }}
            disabled={locked}
            onPress={() => onChange(option)}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View
              style={{
                width: touch,
                height: touch,
                borderRadius: touch / 2,
                borderWidth: 2,
                borderColor: on ? c.text : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View
                style={{
                  borderRadius: touch / 2,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: c.border,
                  opacity: locked ? 0.35 : 1,
                }}>
                {dot}
              </View>
              {locked ? (
                <View style={{ position: 'absolute' }}>
                  <Icon name="lock" size={18} mono color={c.text} />
                </View>
              ) : null}
            </View>
            <Txt variant="small" muted={locked} style={{ fontSize: 13 }}>
              {locked ? k.name(from) : name}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Los músculos trabajados: el color de siempre o un degradado ganado. */
export function TintChoice({
  level,
  base,
  baseName,
  value,
  onChange,
}: {
  level: number;
  /** El color de siempre y cómo se llama. */
  base: string;
  baseName: string;
  value: BodyTint | null;
  onChange: (tint: BodyTint | null) => void;
}) {
  const names = useT().level.tints;
  const options: Option<BodyTint | null>[] = [
    {
      value: null,
      from: 0,
      name: baseName,
      dot: <View style={{ width: SIZE, height: SIZE, backgroundColor: base }} />,
    },
    ...REWARDS.flatMap((r) =>
      r.kind === 'cuerpo'
        ? [{ value: r.tint, from: r.level, name: names[r.tint], dot: <TintDot tint={r.tint} size={SIZE} /> }]
        : [],
    ),
  ];
  return <Dots options={options} level={level} value={value} onChange={onChange} />;
}

/** El resto del cuerpo: el que va con el fondo o un tono ganado. */
export function FigureChoice({
  level,
  auto,
  value,
  onChange,
}: {
  level: number;
  /** El tono que se parece al que sale solo con ese fondo. */
  auto: Tone;
  value: Tone | null;
  onChange: (tone: Tone | null) => void;
}) {
  const { tones, figureAuto } = useT().gymImage;
  const options: Option<Tone | null>[] = [
    { value: null, from: 0, name: figureAuto, dot: <FigureDot tone={auto} size={SIZE} /> },
    ...REWARDS.flatMap((r) =>
      r.kind === 'figura'
        ? [{ value: r.tone, from: r.level, name: tones[r.tone], dot: <FigureDot tone={r.tone} size={SIZE} /> }]
        : [],
    ),
  ];
  return <Dots options={options} level={level} value={value} onChange={onChange} />;
}
