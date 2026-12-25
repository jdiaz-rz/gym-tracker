// La barra de una meta vista de frente: los discos que ya se levantan y, en línea punteada, los que faltan.
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { type GoalPlates, PLATES } from '@/domain/plates';
import type { WeightUnit } from '@/domain/units';
import { useTheme, type Palette } from '@/theme';

const WIDTH = 342;
const HEIGHT = 112;
const MID = HEIGHT / 2;
/** Donde empiezan los discos de la izquierda; los de la derecha van en espejo. */
const START = 122;
const GAP = 3;

/** Los más pesados, rojos y altos; los medianos, claros; los pequeños, grises. */
function lookOf(plate: number, unit: WeightUnit, c: Palette) {
  const share = plate / PLATES[unit][0];
  return {
    width: share >= 0.6 ? 15 : share >= 0.2 ? 11 : 8,
    height: Math.round(34 + 70 * Math.sqrt(share)),
    color: share >= 0.6 ? null : share >= 0.2 ? c.tone('#D8D8D8') : c.tone('#8A8A8A'),
  };
}

export function LoadedBar({ now, missing, unit, label }: GoalPlates & { unit: WeightUnit; label: string }) {
  const c = useTheme();
  let edge = START;
  const plates = [...now.map((p) => ({ p, own: true })), ...missing.map((p) => ({ p, own: false }))].map(
    ({ p, own }) => {
      const look = lookOf(p, unit, c);
      edge -= look.width;
      const x = edge;
      edge -= GAP;
      return { ...look, own, x };
    },
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width="100%" height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Rect x={14} y={MID - 3} width={WIDTH - 28} height={6} rx={3} fill={c.tone('#5C5C5C')} />
        {[START, WIDTH - START - 7].map((x) => (
          <Rect key={x} x={x} y={MID - 7} width={7} height={14} rx={2} fill={c.textMuted} />
        ))}
        {plates.flatMap((d, i) =>
          [d.x, WIDTH - d.x - d.width].map((x) => (
            <Rect
              key={`${i}-${x}`}
              x={d.own ? x : x + 0.5}
              y={MID - d.height / 2}
              width={d.own ? d.width : d.width - 1}
              height={d.height}
              rx={3}
              fill={d.own ? (d.color ?? c.accentBright) : c.background}
              stroke={d.own ? undefined : c.tone('#6B6B6B')}
              strokeWidth={d.own ? 0 : 1}
              strokeDasharray={d.own ? undefined : '3 3'}
            />
          )),
        )}
      </Svg>
    </View>
  );
}
