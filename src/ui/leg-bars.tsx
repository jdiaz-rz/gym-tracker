// Los tramos de unos intervalos en barras: el ancho es lo que duran y las altas son los rápidos.
import { View } from 'react-native';

import { type Intervals, type LegKind, legsOf } from '@/domain/intervals';
import { useTheme } from '@/theme';

/** Lo alto de cada tramo, como parte del rápido. */
const TALL: Record<LegKind, number> = { calentar: 0.5, rapido: 1, suave: 0.32, final: 0.32 };
/** Lo que tarda un kilómetro, para darle ancho a un tramo por distancia. */
const SEC_PER_KM = 330;

export function LegBars({
  plan,
  height,
  done,
  on,
  off,
  label,
}: {
  plan: Intervals;
  height: number;
  /** Cuántos tramos van, con la parte del que está en curso. Sin él salen todos, el rápido en rojo. */
  done?: number;
  /** Los hechos y los que faltan. */
  on?: string;
  off?: string;
  label?: string;
}) {
  const c = useTheme();
  const legs = legsOf(plan);
  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: legs.length > 24 ? 1 : 2 }}>
      {legs.map(({ kind, amount: { distanceM, durationSec } }, i) => {
        const part = done === undefined ? 1 : Math.min(1, Math.max(0, done - i));
        const color = on ?? (kind === 'rapido' ? c.accentBright : c.tone('#8F8F8F'));
        return (
          <View
            key={i}
            style={{
              flexGrow: durationSec ?? (distanceM / 1000) * SEC_PER_KM,
              flexBasis: 0,
              minWidth: 2,
              height: Math.max(8, height * TALL[kind]),
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: off ?? color,
            }}>
            <View style={{ width: `${part * 100}%`, height: '100%', backgroundColor: color }} />
          </View>
        );
      })}
    </View>
  );
}
