// La sugerencia sobre el plan de salidas: subir, una semana suave o volver más suave. Solo cambia si se acepta.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { answerAdvice } from '@/db/outing-plan';
import { amountText } from '@/domain/outing-plan';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import type { OutingWeek } from '@/ui/use-outing-week';

export function AdviceCard({ week, today, onChanged }: { week: OutingWeek; today: string; onChanged: () => void }) {
  const t = useT();
  const k = t.plan.advice;
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  const { advice } = week;
  if (!advice) return null;
  const text = k[advice.kind];
  const answer = (accepted: boolean) => {
    setBusy(true);
    answerAdvice(db, week.sport, advice, accepted, week.last[0]?.date ?? null, today).then(onChanged);
  };
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ gap: 3 }}>
        <Txt variant="subheading">{text.title}</Txt>
        <Txt variant="small" muted>
          {text.why}
        </Txt>
      </View>
      <View style={{ gap: space.xs }}>
        {advice.days.map((d) => (
          <Txt key={d.weekday} style={{ fontWeight: '600' }}>
            {k.change(t.common.weekdays[d.weekday], amountText(d.from, t), amountText(d.to, t))}
          </Txt>
        ))}
      </View>
      <View>
        <Button title={text.yes} disabled={busy} onPress={() => answer(true)} />
        <TextButton title={k.no} onPress={() => (busy ? undefined : answer(false))} />
      </View>
    </Card>
  );
}
