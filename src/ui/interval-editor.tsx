// Los renglones para armar unos intervalos: cada tramo se abre para cambiarlo por tiempo o por distancia.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { type Intervals, MAX_REPS, legAmount, meters, minutes, stepAmount } from '@/domain/intervals';
import type { PlanAmount } from '@/domain/outing-plan';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { Segments, Txt } from '@/ui/primitives';
import { RowsCard } from '@/ui/setting-rows';
import { Stepper } from '@/ui/stepper';

const PARTS = ['warm', 'fast', 'easy', 'reps', 'cool'] as const;
type Part = (typeof PARTS)[number];
type LegPart = Exclude<Part, 'reps'>;
type Measure = 'no' | 'tiempo' | 'distancia';

/** Con qué empieza un tramo al cambiar cómo se mide. En bici las distancias son más largas. */
const FIRST: Record<LegPart, { sec: number; m: number }> = {
  warm: { sec: 10, m: 1000 },
  fast: { sec: 1, m: 400 },
  easy: { sec: 1.5, m: 200 },
  cool: { sec: 5, m: 1000 },
};
const BIKE = 4;

const measureOf = (v: PlanAmount | null): Measure => (!v ? 'no' : v.distanceM === null ? 'tiempo' : 'distancia');

export function IntervalEditor({
  plan,
  sport,
  onChange,
}: {
  plan: Intervals;
  sport: Pick<OutingSport, 'speed'>;
  onChange: (plan: Intervals) => void;
}) {
  const t = useT();
  const k = t.intervals;
  const [open, setOpen] = useState<Part | null>(null);
  const titles: Record<Part, string> = {
    warm: k.legs.calentar,
    fast: k.legs.rapido,
    easy: k.legs.suave,
    reps: k.reps,
    cool: k.legs.final,
  };
  const measure = (part: LegPart, how: Measure) => {
    if (how === measureOf(plan[part])) return;
    const { sec, m } = FIRST[part];
    const next =
      how === 'no' ? null : how === 'tiempo' ? minutes(sec) : meters(sport.speed === 'velocidad' ? m * BIKE : m);
    onChange({ ...plan, [part]: next });
  };
  const reps = (by: number) => onChange({ ...plan, reps: Math.min(MAX_REPS, Math.max(1, plan.reps + by)) });

  return (
    <RowsCard>
      {PARTS.map((part) => {
        const amount = part === 'reps' ? null : plan[part];
        const value = part === 'reps' ? String(plan.reps) : amount ? legAmount(amount, t) : k.none;
        const opened = open === part;
        return (
          <View key={part}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${titles[part]}: ${value}`}
              accessibilityState={{ expanded: opened }}
              onPress={() => setOpen(opened ? null : part)}
              style={({ pressed }) => ({
                minHeight: 60,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                opacity: pressed ? 0.6 : 1,
              })}>
              <Txt variant="subheading" style={{ flex: 1 }}>
                {titles[part]}
              </Txt>
              <Txt muted={part !== 'reps' && !amount} style={{ fontWeight: part === 'reps' || amount ? '600' : '400' }}>
                {value}
              </Txt>
              <View style={{ transform: [{ rotate: opened ? '-90deg' : '90deg' }] }}>
                <Icon name="forward" size={18} />
              </View>
            </Pressable>
            {opened ? (
              <View style={{ gap: space.md, paddingBottom: space.lg }}>
                {part === 'reps' ? (
                  <Stepper layout="big" label={k.reps} value={value} onMinus={() => reps(-1)} onPlus={() => reps(1)} />
                ) : (
                  <>
                    <Segments<Measure>
                      options={[
                        // Sin rápido o sin suave no habría intervalos.
                        ...(part === 'warm' || part === 'cool' ? [{ value: 'no', label: k.no } as const] : []),
                        { value: 'tiempo', label: k.time },
                        { value: 'distancia', label: k.distance },
                      ]}
                      value={measureOf(amount)}
                      onChange={(how) => measure(part, how)}
                    />
                    {amount ? (
                      <Stepper
                        layout="big"
                        label={amount.distanceM === null ? k.time : k.distance}
                        value={value}
                        onMinus={() => onChange({ ...plan, [part]: stepAmount(amount, -1) })}
                        onPlus={() => onChange({ ...plan, [part]: stepAmount(amount, 1) })}
                      />
                    ) : null}
                  </>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
    </RowsCard>
  );
}
