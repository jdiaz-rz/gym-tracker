// Cómo salieron los tramos rápidos de una salida: una barra por cada uno, más larga si fue más rápido, y qué tan parejos.
import { View } from 'react-native';

import type { DoneIntervals } from '@/db/intervals';
import { fastLegs, intervalsText, legAmount, legsSpread } from '@/domain/intervals';
import { durationText, speedText } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { Card, SectionLabel, Txt } from '@/ui/primitives';

export function IntervalResults({ done, sport }: { done: DoneIntervals; sport: Pick<OutingSport, 'speed'> }) {
  const c = useTheme();
  const t = useT();
  const k = t.intervals;
  const legs = fastLegs(done.plan, done.ends);
  if (!legs.length) return null;
  const speed = (l: (typeof legs)[number]) => l.meters / l.sec;
  const top = Math.max(...legs.map(speed));
  const spread = legsSpread(legs);
  const apart = spread && (sport.speed === 'velocidad' ? Math.round(spread.kmh * 10) / 10 : spread.secPerKm);
  return (
    <>
      <SectionLabel
        actions={
          <Txt variant="small" muted>
            {intervalsText(done.plan, t)}
          </Txt>
        }>
        {k.result}
      </SectionLabel>
      <Card style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: spread ? space.lg : space.sm }}>
        {legs.map((l) => {
          const amount = legAmount({ distanceM: Math.round(l.meters), durationSec: null }, t);
          const pace = speedText({ distanceM: l.meters, durationSec: l.sec }, sport, t) ?? '—';
          return (
            <View
              key={l.rep}
              accessible
              accessibilityLabel={k.row(l.rep, amount, durationText(Math.round(l.sec)), pace)}
              style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Txt muted style={{ width: 20 }}>
                {l.rep}
              </Txt>
              <View style={{ flex: 1 }}>
                <View
                  style={{
                    width: `${Math.max(6, top ? (speed(l) / top) * 100 : 0)}%`,
                    height: 14,
                    borderRadius: 4,
                    backgroundColor: legs.length > 1 && speed(l) === top ? c.accentBright : c.tone('#5A5A5A'),
                  }}
                />
              </View>
              <View style={{ minWidth: 98, alignItems: 'flex-end' }}>
                <Amount text={pace} size={15} unitSize={13} />
              </View>
            </View>
          );
        })}
        {spread ? (
          <View accessible style={{ marginTop: space.sm, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
            <Txt variant="subheading">{apart ? k.fastest(spread.rep, spread.rep === legs.at(-1)!.rep) : k.even}</Txt>
            {apart ? (
              <Txt variant="small" muted style={{ marginTop: 2 }}>
                {sport.speed === 'velocidad' ? k.apartSpeed(apart.toLocaleString(t.common.locale)) : k.apartPace(apart)}
              </Txt>
            ) : null}
          </View>
        ) : null}
      </Card>
    </>
  );
}
