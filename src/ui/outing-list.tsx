// Piezas de las salidas que comparten Registrar e Historial: la lista y la línea de totales.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { shortDate } from '@/domain/logging';
import { type Outing, distanceText, durationText, speedText, totalsOf } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { space, touch, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';
import { Icon } from '@/ui/icon';

/** "2 salidas, 10,3 km, 54:20" */
export function totalsText(outings: Outing[], sport: OutingSport, t: Dict): string {
  const total = totalsOf(outings);
  const parts = [t.sports.outings(total.count)];
  if (total.count > 0) {
    if (sport.distance) parts.push(distanceText(total.distanceM, t));
    parts.push(durationText(total.durationSec));
  }
  return parts.join(', ');
}

/** Lo de la semana: la distancia (o el tiempo) en grande y lo demás debajo. */
export function WeekTotals({ outings, sport }: { outings: Outing[]; sport: OutingSport }) {
  const t = useT();
  const total = totalsOf(outings);
  const time = durationText(total.durationSec);
  const count = t.sports.outings(total.count);
  return (
    <Card style={{ padding: space.lg, gap: space.xs }}>
      <Txt variant="number">{sport.distance ? distanceText(total.distanceM, t) : time}</Txt>
      <Txt muted>{sport.distance && total.count > 0 ? `${count}, ${time}` : count}</Txt>
    </Card>
  );
}

export function OutingList({ outings, sport }: { outings: Outing[]; sport: OutingSport }) {
  const c = useTheme();
  const t = useT();
  return (
    <Card>
      {outings.map((o, i) => {
        const main = o.distanceM === null ? durationText(o.durationSec) : distanceText(o.distanceM, t);
        const detail = [
          o.distanceM === null ? null : durationText(o.durationSec),
          speedText(o, sport, t),
          o.climbM === null ? null : t.sports.history.climb(o.climbM),
        ].filter(Boolean);
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/salida', params: { id: o.id } })}
            style={({ pressed }) => ({
              minHeight: touch,
              padding: space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.border,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1 }}>
              <Txt variant="small" muted>
                {shortDate(o.date, t)}
              </Txt>
              <Txt variant="heading">{main}</Txt>
              {detail.length > 0 ? (
                <Txt variant="small" muted>
                  {detail.join(', ')}
                </Txt>
              ) : null}
            </View>
            <Icon name="forward" size={18} color={c.textFaint} />
          </Pressable>
        );
      })}
    </Card>
  );
}
