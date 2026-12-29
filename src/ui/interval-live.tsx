// En qué tramo va una salida con intervalos: lo que falta en grande, cuál sigue y todos los tramos en una tira.
import { useEffect } from 'react';
import { View } from 'react-native';

import { type Intervals, type Mark, legAmount, legName, legNow, legsOf } from '@/domain/intervals';
import type { PlanAmount } from '@/domain/outing-plan';
import { durationText } from '@/domain/outings';
import { checkLeg, skipLeg } from '@/gps/recorder';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Button, Card, CheckMark, Txt } from '@/ui/primitives';

/** Lo que falta: el número grande y lo que es. */
function leftParts({ distanceM, durationSec }: PlanAmount, t: Dict): [string, string] {
  const k = t.intervals.left;
  if (distanceM === null) return [durationText(durationSec), k.time];
  if (distanceM < 1000) return [String(distanceM), k.m];
  return [(distanceM / 1000).toFixed(2).replace('.', t.common.decimal), k.km];
}

export function IntervalLive({
  plan,
  ends,
  now,
  paused,
}: {
  plan: Intervals;
  ends: Mark[];
  now: Mark;
  paused: boolean;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.intervals;
  const legs = legsOf(plan);
  const at = legNow(legs, ends, now);
  const due = at !== null && at.left.durationSec === 0;
  useEffect(() => {
    if (due && !paused) checkLeg();
  }, [due, paused]);

  if (!at)
    return (
      <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <CheckMark on size={30} />
        <View style={{ flex: 1 }}>
          <Txt accessibilityLiveRegion="polite" variant="subheading">
            {k.done}
          </Txt>
          <Txt variant="small" muted>
            {k.doneWhat}
          </Txt>
        </View>
      </Card>
    );
  const [amount, what] = leftParts(at.left, t);
  const fast = at.leg.kind === 'rapido';
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View>
        <Txt
          accessibilityLiveRegion="polite"
          variant="heading"
          style={{ fontSize: 24, lineHeight: 30, color: fast ? c.tone('#E03131') : c.text }}>
          {legName(at.leg, plan.reps, t)}
        </Txt>
        <View
          accessible
          style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.md }}>
          <Txt
            variant="number"
            maxFontSizeMultiplier={1.1}
            style={{ fontSize: 72, lineHeight: 80, color: paused ? c.tone('#8F8F8F') : c.text }}>
            {amount}
          </Txt>
          <Txt muted>{what}</Txt>
        </View>
      </View>
      <View
        accessible
        accessibilityLabel={k.progress(ends.length + 1, legs.length)}
        style={{ flexDirection: 'row', gap: legs.length > 24 ? 1 : 3 }}>
        {legs.map((leg, i) => {
          const part = i < ends.length ? 1 : i === ends.length ? at.part : 0;
          const quick = leg.kind === 'rapido';
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: quick ? 14 : 8,
                alignSelf: 'flex-end',
                borderRadius: 3,
                overflow: 'hidden',
                backgroundColor: c.tone('#333333'),
              }}>
              <View
                style={{
                  width: `${part * 100}%`,
                  height: '100%',
                  backgroundColor: quick ? c.accentBright : c.tone('#8F8F8F'),
                }}
              />
            </View>
          );
        })}
      </View>
      <Txt>{at.next ? k.next(legName(at.next, plan.reps, t), legAmount(at.next.amount, t)) : k.last}</Txt>
      <Button kind="secondary" title={k.skip} disabled={paused} onPress={skipLeg} />
    </Card>
  );
}
