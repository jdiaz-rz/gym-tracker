// Lo que la app pregunta sobre el plan de salidas: si lo cambia un poco, y cuál era una salida de otro día.
// Nada cambia si no se acepta.
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, View } from 'react-native';

import { addApart, answerAdvice, changeThisWeek } from '@/db/outing-plan';
import { distanceText, durationText } from '@/domain/outings';
import { amountText, isOpen, whatText } from '@/domain/outing-plan';
import { relativeDay, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { KIND_ICON } from '@/ui/plan-kind';
import { Card, CheckMark, SmallButton, Txt } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';
import type { OutingWeek } from '@/ui/use-outing-week';

type Props = { week: OutingWeek; today: string; onChanged: () => void };

/** Subir, una semana suave o volver más suave. */
export function AdviceCard({ week, today, onChanged }: Props) {
  const c = useTheme();
  const t = useT();
  const k = t.plan.advice;
  const db = useSQLiteContext();
  const [busy, setBusy] = useBusy();
  const { advice } = week;
  if (!advice) return null;
  const text = k[advice.kind];
  const answer = (accepted: boolean) => () => {
    setBusy(true);
    answerAdvice(db, week.sport, advice, accepted, week.last[0]?.date ?? null, today).then(onChanged);
  };
  return (
    <Card style={{ paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: space.lg }}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Icon name={advice.kind === 'subir' ? 'progress' : 'easy'} size={28} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="subheading">{text.title}</Txt>
          <Txt variant="small" muted>
            {text.why}
          </Txt>
        </View>
      </View>
      <View style={{ marginVertical: 14 }}>
        {advice.days.map((d) => {
          const [day, from, to] = [t.common.weekdays[d.weekday], amountText(d.from, t), amountText(d.to, t)];
          return (
            <View
              key={d.weekday}
              accessible
              accessibilityLabel={k.change(day, from, to)}
              style={{
                minHeight: 44,
                borderTopWidth: 1,
                borderTopColor: c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}>
              <Txt style={{ flex: 1 }}>{day}</Txt>
              <Txt muted>{from}</Txt>
              <Icon name="forward" size={16} color={c.tone('#8F8F8F')} />
              <Txt variant="subheading" style={{ minWidth: 58, textAlign: 'right' }}>
                {to}
              </Txt>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton grow title={k.no} disabled={busy} onPress={answer(false)} />
        <SmallButton grow accent title={text.yes} disabled={busy} onPress={answer(true)} />
      </View>
    </Card>
  );
}

/** Saliste un día que no tocaba: ¿cuál del plan era? */
export function LooseOuting({ week, today, onChanged }: Props) {
  const c = useTheme();
  const t = useT();
  const k = t.plan.loose;
  const db = useSQLiteContext();
  const { loose, sport } = week;
  if (!loose) return null;
  const amount = loose.distanceM === null ? durationText(loose.durationSec) : distanceText(loose.distanceM, t);
  const row = (pressed: boolean) =>
    ({
      minHeight: 58,
      borderTopWidth: 1,
      borderTopColor: c.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      opacity: pressed ? 0.6 : 1,
    }) as const;
  return (
    <Card style={{ paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: 6 }}>
      <Txt variant="subheading">{k.title(relativeDay(loose.date, today, t), amount)}</Txt>
      <Txt variant="small" muted style={{ marginTop: 3, marginBottom: space.md }}>
        {k.ask}
      </Txt>
      {week.planned.filter(isOpen).map((w) => (
        <Pressable
          key={w.weekday}
          accessibilityRole="button"
          onPress={() => changeThisWeek(db, sport, w.weekday, today, { date: loose.date }).then(onChanged)}
          style={({ pressed }) => row(pressed)}>
          <Icon name={KIND_ICON[w.values.kind]} size={26} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontWeight: '600' }}>{whatText(w.values, t)}</Txt>
            <Txt variant="small" muted>
              {w.date === today ? t.plan.today : t.common.weekdays[weekdayOfDate(w.date)]}
            </Txt>
          </View>
          <CheckMark on={false} />
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => addApart(db, sport, loose.id, today).then(onChanged)}
        style={({ pressed }) => row(pressed)}>
        <Txt style={{ fontWeight: '600', color: c.textSoft }}>{k.apart}</Txt>
      </Pressable>
    </Card>
  );
}
