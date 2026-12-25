// En el plan de salidas: prender el recordatorio y elegir la hora. Viene apagado.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { getReminder, saveReminder } from '@/db/outing-plan';
import { type Clock, FIRST_CLOCK, clockText, moveClock } from '@/domain/outing-reminder';
import type { OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { TextButton, Warning } from '@/ui/pieces';
import { CAN_REMIND, askReminders, syncReminders } from '@/ui/plan-reminders';
import { Button, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { Stepper } from '@/ui/stepper';
import { Window } from '@/ui/window';

export function PlanReminder({ sport }: { sport: OutingSportId }) {
  const t = useT();
  const k = t.plan.reminder;
  const db = useSQLiteContext();
  /** Undefined mientras carga. */
  const [at, setAt] = useState<Clock | null | undefined>(undefined);
  const [editing, setEditing] = useState<Clock | null>(null);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    let alive = true;
    getReminder(db, sport).then((c) => alive && setAt(c));
    return () => {
      alive = false;
    };
  }, [db, sport]);
  if (at === undefined) return null;

  const save = (next: Clock | null) => {
    setAt(next);
    setEditing(null);
    saveReminder(db, sport, next).then(() => syncReminders(db));
  };
  const toggle = async () => {
    setDenied(false);
    if (at) return save(null);
    if (await askReminders()) setEditing(FIRST_CLOCK);
    else setDenied(true);
  };
  return (
    <View style={{ marginTop: space.sm, gap: space.sm }}>
      <RowsCard>
        <SettingRow
          icon="bell"
          title={k.switch}
          detail={CAN_REMIND ? k.detail : k.web}
          on={CAN_REMIND ? !!at : undefined}
          onPress={CAN_REMIND ? toggle : undefined}
        />
        {at ? <SettingRow title={clockText(at, t)} detail={k.change} onPress={() => setEditing(at)} /> : null}
      </RowsCard>
      {denied ? <Warning>{k.denied}</Warning> : null}
      {editing ? <ClockWindow value={editing} onSave={save} onClose={() => setEditing(null)} /> : null}
    </View>
  );
}

function ClockWindow({
  value,
  onSave,
  onClose,
}: {
  value: Clock;
  onSave: (clock: Clock) => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.plan.reminder;
  const [clock, setClock] = useState(value);
  const move = (minutes: number) => () => setClock((c) => moveClock(c, minutes));
  return (
    <Window title={k.when} onClose={onClose}>
      <View style={{ marginTop: space.md, gap: space.lg }}>
        <Txt variant="number" accessibilityLiveRegion="polite" style={{ fontSize: 40, lineHeight: 46 }}>
          {clockText(clock, t)}
        </Txt>
        <View style={{ gap: space.sm }}>
          <Stepper label={k.hour} value={String(clock.hour % 12 || 12)} onMinus={move(-60)} onPlus={move(60)} />
          <Stepper label={k.minute} value={String(clock.minute).padStart(2, '0')} onMinus={move(-5)} onPlus={move(5)} />
        </View>
        <View>
          <Button title={t.common.save} onPress={() => onSave(clock)} />
          <TextButton title={t.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}
