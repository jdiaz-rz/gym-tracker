// Los días en que se hizo un ejercicio, del más nuevo al más viejo, con su trofeo si hubo récord.
import { View } from 'react-native';

import { shortDate, summarizeSets } from '@/domain/logging';
import { summarizeWithDrops } from '@/domain/drops';
import type { SessionPoint } from '@/domain/records';
import type { WeightUnit } from '@/domain/units';
import type { WarmupSet } from '@/domain/warmup';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, SectionLabel, Txt } from '@/ui/primitives';

export function ExerciseHistory({
  sessions,
  records,
  warmups,
  unit,
  timed,
}: {
  sessions: SessionPoint[];
  /** Series que fueron récord en su momento. */
  records: Set<string>;
  warmups: WarmupSet[];
  unit: WeightUnit;
  /** Las repeticiones son segundos. */
  timed: boolean | undefined;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.exercise;
  return (
    <>
      <SectionLabel>{k.history}</SectionLabel>
      <Card style={{ paddingHorizontal: space.lg }}>
        {[...sessions].reverse().map((s, i) => {
          const record = s.sets.some((x) => records.has(x.id));
          const warm = warmups.filter((w) => w.date === s.date);
          return (
            <View
              key={s.date}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 52,
                paddingVertical: space.sm,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
              }}>
              <Txt variant="small" muted style={{ width: 100 }}>
                {shortDate(s.date, t)}
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '600' }}>{summarizeWithDrops(s.sets, unit, t, timed)}</Txt>
                {warm.length ? (
                  <Txt variant="small" muted>
                    {t.progress.day.warmup}: {summarizeSets(warm, unit, t, timed).split('\n').join(', ')}
                  </Txt>
                ) : null}
              </View>
              {record ? <Icon name="cup" size={24} color={c.warning} accessibilityLabel={k.record} /> : null}
            </View>
          );
        })}
      </Card>
      {records.size > 0 ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.trophyDays}
        </Txt>
      ) : null}
    </>
  );
}
