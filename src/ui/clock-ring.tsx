// Un tiempo en grande dentro de su aro: el descanso que corre o una serie que se mide por tiempo.
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Txt } from '@/ui/primitives';

const SIZE = 196;
const R = 90;
const LENGTH = 2 * Math.PI * R;

export function ClockRing({
  label,
  clock,
  a11y,
  share,
  color,
  track,
  soft,
  mark,
}: {
  label: string;
  clock: string;
  a11y: string;
  /** Cuánto del aro va lleno, de 0 a 1. */
  share: number;
  color: string;
  track: string;
  /** Color del texto pequeño. */
  soft: string;
  /** Una raya en el aro, en el mismo 0 a 1. */
  mark?: { at: number; color: string };
}) {
  return (
    <View style={{ width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 196 196" style={{ position: 'absolute' }}>
        <Circle cx={98} cy={98} r={R} fill="none" stroke={track} strokeWidth={12} />
        <Circle
          cx={98}
          cy={98}
          r={R}
          fill="none"
          stroke={color}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={[LENGTH * share, LENGTH]}
          transform="rotate(-90 98 98)"
        />
        {mark ? (
          <Circle
            cx={98}
            cy={98}
            r={R}
            fill="none"
            stroke={mark.color}
            strokeWidth={18}
            strokeDasharray={[3, LENGTH]}
            transform={`rotate(${mark.at * 360 - 90} 98 98)`}
          />
        ) : null}
      </Svg>
      <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: soft }}>
        {label}
      </Txt>
      <Txt
        variant="hero"
        accessibilityLabel={a11y}
        style={{ fontSize: 58, lineHeight: 62, letterSpacing: -1.2, fontVariant: ['tabular-nums'] }}>
        {clock}
      </Txt>
    </View>
  );
}
