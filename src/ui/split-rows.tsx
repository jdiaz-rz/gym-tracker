// Los parciales de una salida: una barra por kilómetro (más larga, más rápido) con su ritmo o velocidad.
import { View } from 'react-native';

import type { Split } from '@/domain/outing-path';
import { speedText } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { Card, Txt } from '@/ui/primitives';

export function SplitRows({
  splits,
  sport,
  newestFirst,
}: {
  splits: Split[];
  sport: Pick<OutingSport, 'speed' | 'splitM'>;
  newestFirst?: boolean;
}) {
  const c = useTheme();
  const t = useT();
  const speed = (s: Split) => s.lengthM / Math.max(1, s.sec);
  const top = Math.max(...splits.map(speed));
  // El más rápido se busca entre los completos, y solo si hay con quién compararlo.
  const whole = splits.filter((s) => s.lengthM === sport.splitM && !s.filled);
  const best = whole.length > 1 ? Math.max(...whole.map(speed)) : null;
  const rows = newestFirst ? [...splits].reverse() : splits;
  return (
    <Card style={{ paddingHorizontal: space.lg, paddingVertical: space.sm }}>
      {rows.map((s) => {
        const km = String(Math.round(s.toM / 10) / 100).replace('.', t.common.decimal);
        const value = speedText({ distanceM: s.lengthM, durationSec: s.sec }, sport, t) ?? '';
        const fastest = whole.includes(s) && speed(s) === best;
        return (
          <View
            key={s.toM}
            accessible
            accessibilityLabel={t.record.route.split(km, value)}
            style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Txt muted numberOfLines={1} style={{ width: 42 }}>
              {km}
            </Txt>
            <View style={{ flex: 1 }}>
              <View
                style={{
                  width: `${Math.max(6, (speed(s) / top) * 100)}%`,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: fastest ? c.accentBright : c.tone('#5A5A5A'),
                }}
              />
            </View>
            <View style={{ minWidth: 98, alignItems: 'flex-end' }}>
              <Amount text={value} size={15} unitSize={13} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}
