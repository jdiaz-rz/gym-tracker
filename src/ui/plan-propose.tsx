// La app propone un plan de salidas: cuántos días, cuáles, y cómo quedaría antes de usarlo.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { listOutings } from '@/db/outings';
import {
  type Basis,
  LOOK_BACK,
  type PlanDraft,
  basisFrom,
  basisOf,
  proposePlan,
  suggestDays,
} from '@/domain/outing-advice';
import { planDistance, readAmount, whatText } from '@/domain/outing-plan';
import { distanceText } from '@/domain/outings';
import { WEEKDAYS, type Weekday } from '@/domain/routine';
import type { OutingSport, OutingSportId } from '@/domain/sports';
import { addDays } from '@/domain/week';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { BigStepField } from '@/ui/fields';
import { TextButton } from '@/ui/pieces';
import { Button, Segments, Txt } from '@/ui/primitives';
import { Window } from '@/ui/window';

const COUNTS = ['1', '2', '3', '4', '5', '6'] as const;

export function PlanPropose({
  sport,
  today,
  legDays,
  replaces,
  onUse,
  onClose,
}: {
  sport: OutingSport & { id: OutingSportId };
  today: string;
  legDays: Weekday[];
  /** Ya hay un plan. */
  replaces: boolean;
  onUse: (days: PlanDraft[]) => void;
  onClose: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.plan.propose;
  const db = useSQLiteContext();
  /** Undefined mientras carga. */
  const [known, setKnown] = useState<Basis | null | undefined>(undefined);
  const [text, setText] = useState('');
  const [days, setDays] = useState<Weekday[]>(() => suggestDays(3, legDays));
  useEffect(() => {
    let alive = true;
    listOutings(db, sport.id, addDays(today, -LOOK_BACK), today).then((o) => alive && setKnown(basisOf(o, today)));
    return () => {
      alive = false;
    };
  }, [db, sport.id, today]);
  if (known === undefined) return null;

  const shown = (n: number) => String(n).replace('.', t.common.decimal);
  const can = readAmount(text, 'km')?.distanceM ?? null;
  const basis = known ?? (can ? basisFrom(can) : null);
  const plan = basis ? proposePlan(days, basis, sport, legDays) : [];
  const round = (m: number) => distanceText(Math.round(m / 100) * 100, t);
  const total = planDistance(plan);
  const toggle = (d: Weekday) =>
    setDays((now) => (now.includes(d) ? now.filter((x) => x !== d) : [...now, d].sort((a, b) => a - b)));

  return (
    <Window title={k.title} onClose={onClose}>
      <View style={{ marginTop: space.xs, gap: 18 }}>
        {known ? (
          <Txt muted>{known.back ? k.back : k.from(round(known.weeklyM), round(known.longestM))}</Txt>
        ) : (
          <View style={{ marginTop: space.md, gap: space.xs }}>
            <Txt variant="subheading">{k.can}</Txt>
            <Txt variant="small" muted>
              {k.canNote}
            </Txt>
            <BigStepField
              value={text}
              onChangeText={setText}
              less={t.plan.form.less.km}
              more={t.plan.form.more.km}
              onStep={(sign) => setText(shown(Math.max(0, Math.round(((can ?? 0) / 1000 + sign) * 100) / 100)))}
              placeholder="0"
              keyboardType="decimal-pad"
              returnKeyType="done"
              selectTextOnFocus
              maxLength={6}
              accessibilityLabel={k.can}
            />
          </View>
        )}
        <View style={{ gap: space.sm }}>
          <Txt variant="subheading">{k.days}</Txt>
          <Segments
            options={COUNTS.map((n) => ({ value: n, label: n }))}
            value={COUNTS.find((n) => Number(n) === days.length) ?? null}
            onChange={(n) => setDays(suggestDays(Number(n), legDays))}
          />
        </View>
        <View style={{ gap: space.sm }}>
          <Txt variant="subheading">{k.which}</Txt>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {WEEKDAYS.map((d) => {
              const on = days.includes(d);
              return (
                <Pressable
                  key={d}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={t.common.weekdays[d]}
                  onPress={() => toggle(d)}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 48,
                    borderRadius: radius.sm + 2,
                    backgroundColor: on ? c.text : c.panel,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.75 : 1,
                  })}>
                  <Txt variant="small" style={{ fontWeight: '600', color: on ? c.background : c.textSoft }}>
                    {t.common.weekdaysShort[d][0]}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          {legDays.length ? (
            <Txt variant="small" muted>
              {k.legs}
            </Txt>
          ) : null}
        </View>
        {total ? (
          <View>
            {plan.map((p, i) => (
              <View
                key={p.weekday}
                style={{
                  minHeight: 48,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: c.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: space.md,
                }}>
                <Txt>{t.common.weekdays[p.weekday]}</Txt>
                <Txt style={{ fontWeight: '600' }}>{whatText(p, t)}</Txt>
              </View>
            ))}
            <Txt variant="small" muted style={{ marginTop: space.sm }}>
              {`${t.plan.total(distanceText(total, t), plan.length)}. ${replaces ? k.replaces : k.after}`}
            </Txt>
          </View>
        ) : null}
        <View>
          <Button title={k.use} disabled={!total} onPress={() => onUse(plan)} />
          <TextButton title={t.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}
