// Cómo salieron los tramos rápidos de una salida: una barra por cada uno, más larga si fue más rápido.
import { View } from 'react-native';

import type { DoneIntervals } from '@/db/intervals';
import { fastLegs, intervalsText, legAmount } from '@/domain/intervals';
import { durationText, speedText } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Card, SectionLabel, Txt } from '@/ui/primitives';

export function IntervalResults({ done, sport }: { done: DoneIntervals; sport: Pick<OutingSport, 'speed'> }) {
  const c = useTheme();
  const t = useT();
  const k = t.intervals;
  const legs = fastLegs(done.plan, done.ends);
  if (!legs.length) return null;
  const speed = (l: (typeof legs)[number]) => l.meters / l.sec;
  const top = Math.max(...legs.map(speed));
  const { distanceM } = done.plan.fast;
  /** Se saltó antes de completarlo: su tiempo solo parecería mejor que los demás. */
  const cut = (l: (typeof legs)[number]) => distanceM !== null && l.meters < distanceM * 0.95;
  return (
    <>
      <SectionLabel>{k.result}</SectionLabel>
      <Card style={{ paddingHorizontal: space.lg, paddingVertical: space.sm }}>
        {legs.map((l) => {
          const time = durationText(Math.round(l.sec));
          const amount = legAmount({ distanceM: Math.round(l.meters), durationSec: null }, t);
          const pace = speedText({ distanceM: l.meters, durationSec: l.sec }, sport, t) ?? '—';
          return (
            <View
              key={l.rep}
              accessible
              accessibilityLabel={k.row(l.rep, amount, time, pace)}
              style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Txt muted style={{ width: 24 }}>
                {l.rep}
              </Txt>
              {/* Lo que cambia de uno a otro: el tiempo si se midió por distancia, los metros si fue por tiempo. */}
              <Txt style={{ width: 64, fontWeight: '600' }}>{distanceM === null || cut(l) ? amount : time}</Txt>
              <View style={{ flex: 1 }}>
                <View
                  style={{
                    width: `${Math.max(6, top ? (speed(l) / top) * 100 : 0)}%`,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: legs.length > 1 && speed(l) === top ? c.accentBright : c.tone('#5A5A5A'),
                  }}
                />
              </View>
              <Txt style={{ width: 98, textAlign: 'right' }}>{pace}</Txt>
            </View>
          );
        })}
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.sm }}>
        {intervalsText(done.plan, t)}
      </Txt>
    </>
  );
}
