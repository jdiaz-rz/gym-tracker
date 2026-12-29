// La insignia del nivel, con su número. Cada diez niveles cambia de forma: de un círculo a una estrella de más puntas.
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { frameOf } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

/** Puntas de cada forma y qué tan hundido va lo que queda entre ellas; sin hundir es un polígono. */
const SHAPES = [
  null,
  { tips: 6, dip: null },
  { tips: 8, dip: null },
  { tips: 8, dip: 0.84 },
  { tips: 12, dip: 0.86 },
  { tips: 16, dip: 0.88 },
] as const;

function outline(shape: NonNullable<(typeof SHAPES)[number]>, radius: number): string {
  const n = shape.dip === null ? shape.tips : shape.tips * 2;
  const points = Array.from({ length: n }, (_, i) => {
    const r = shape.dip !== null && i % 2 ? radius * shape.dip : radius;
    const angle = (i / n) * 2 * Math.PI - Math.PI / 2;
    return `${(50 + r * Math.cos(angle)).toFixed(2)} ${(50 + r * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

export function LevelBadge({ level, size }: { level: number; size: number }) {
  const c = useTheme();
  const t = useT();
  const shape = SHAPES[frameOf(level)];
  const text = String(level);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.level.name(level)}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        {shape ? (
          <>
            <Path
              d={outline(shape, 44)}
              fill={c.accent}
              stroke={c.accentBright}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <Path
              d={outline(shape, 34)}
              fill="none"
              stroke={c.onAccent}
              strokeOpacity={0.35}
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          </>
        ) : (
          <Circle cx={50} cy={50} r={45} fill={c.accent} stroke={c.accentBright} strokeWidth={5} />
        )}
      </Svg>
      <Txt
        variant="number"
        maxFontSizeMultiplier={1}
        style={{
          fontSize: size * (text.length > 2 ? 0.28 : 0.38),
          lineHeight: size * 0.48,
          color: c.onAccent,
        }}>
        {text}
      </Txt>
    </View>
  );
}
