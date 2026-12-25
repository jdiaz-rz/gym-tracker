// El rango más alto que ha tenido un músculo y, al abrirlo, cuándo y con qué serie llegó a cada uno.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { RankedLift } from '@/db/ranks';
import { fullDayMonth, loadText } from '@/domain/logging';
import type { MuscleRank } from '@/domain/ranks';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { useRankColors } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';

type Props = { reached: MuscleRank['reached']; lifts: Record<string, RankedLift>; today: string };

export function RankHistory({ reached, lifts, today }: Props) {
  const c = useTheme();
  const ranked = useRankColors();
  const t = useT();
  const k = t.ranks;
  const [open, setOpen] = useState(false);
  const highest = reached.at(-1);
  if (!highest) return null;
  const row = { flexDirection: 'row', alignItems: 'center', gap: space.md } as const;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({ ...row, minHeight: 48, opacity: pressed ? 0.6 : 1 })}>
        <RankEmblem rank={highest.rank} size={36} />
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {k.highest}
          </Txt>
          <Txt style={{ fontWeight: '600', color: ranked.text[highest.rank] }}>{k.names[highest.rank]}</Txt>
        </View>
        <Txt variant="small" muted>
          {fullDayMonth(highest.best.date, today, t)}
        </Txt>
        <Icon name={open ? 'up' : 'down'} size={22} />
      </Pressable>
      {open ? (
        <View style={{ marginTop: space.sm, gap: space.sm }}>
          <Txt variant="small" muted>
            {k.reached}
          </Txt>
          {[...reached].reverse().map(({ rank, best }) => {
            const { exerciseName, variantName, unit } = lifts[best.variantId];
            const what =
              best.weightKg === 0
                ? k.targetReps(best.reps)
                : `${loadText(best.weightKg, unit, t)} ${unit} × ${best.reps}`;
            return (
              <View key={rank} style={{ ...row, minHeight: 52 }}>
                <RankEmblem rank={rank} size={28} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '600', color: ranked.text[rank] }}>{k.names[rank]}</Txt>
                  <Txt variant="small" muted>
                    {`${exerciseName} (${variantName.toLowerCase()}), ${what}`}
                  </Txt>
                </View>
                <Txt variant="small" muted>
                  {fullDayMonth(best.date, today, t)}
                </Txt>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
