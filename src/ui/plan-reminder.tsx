// En el plan de salidas: prender el recordatorio y elegir la hora. Viene apagado.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { getReminder, saveReminder } from '@/db/outing-plan';
import { type Clock, FIRST_CLOCK, clockText, moveClock } from '@/domain/outing-reminder';
import type { OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { TextButton, Warning } from '@/ui/pieces';
import { CAN_REMIND, askReminders, syncReminders } from '@/ui/plan-reminders';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { Window } from '@/ui/window';

export function PlanReminder({ sport }: { sport: OutingSportId }) {
  const c = useTheme();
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
    <View style={{ gap: space.sm }}>
      <RowsCard>
        <SettingRow
          icon="bell"
          title={k.switch}
          detail={CAN_REMIND ? k.detail : k.web}
          on={CAN_REMIND ? !!at : undefined}
          onPress={CAN_REMIND ? toggle : undefined}
        />
        {at ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setEditing(at)}
            style={({ pressed }) => ({
              minHeight: 56,
              paddingLeft: 28 + space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.6 : 1,
            })}>
            <Txt variant="heading" style={{ flex: 1 }}>
              {clockText(at, t)}
            </Txt>
            <Txt variant="small" style={{ fontWeight: '600', color: c.textSoft }}>
              {k.change}
            </Txt>
          </Pressable>
        ) : null}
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
      <View style={{ marginTop: space.lg, gap: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Dial
            value={String(clock.hour % 12 || 12)}
            label={k.hour}
            more={k.more.hour}
            less={k.less.hour}
            onMore={move(60)}
            onLess={move(-60)}
          />
          <Txt variant="number" style={{ marginBottom: 27, fontSize: 40, lineHeight: 46 }}>
            :
          </Txt>
          <Dial
            value={String(clock.minute).padStart(2, '0')}
            label={k.minute}
            more={k.more.minute}
            less={k.less.minute}
            onMore={move(5)}
            onLess={move(-5)}
          />
          <Txt variant="heading" style={{ width: 58, marginBottom: 27, textAlign: 'center' }}>
            {k.pm(clock.hour >= 12)}
          </Txt>
        </View>
        <View>
          <Button title={t.common.save} onPress={() => onSave(clock)} />
          <TextButton title={t.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Window>
  );
}

/** La hora o los minutos, con + encima y − debajo. */
function Dial({
  value,
  label,
  more,
  less,
  onMore,
  onLess,
}: {
  value: string;
  label: string;
  /** Lo que leen + y − en el lector de pantalla. */
  more: string;
  less: string;
  onMore: () => void;
  onLess: () => void;
}) {
  return (
    <View style={{ flex: 1, gap: space.sm }}>
      <View style={{ flexDirection: 'row' }}>
        <IconButton filled grow icon="add" size={22} label={more} onPress={onMore} />
      </View>
      <Txt
        variant="number"
        accessibilityLiveRegion="polite"
        style={{ fontSize: 52, lineHeight: 60, textAlign: 'center' }}>
        {value}
      </Txt>
      <View style={{ flexDirection: 'row' }}>
        <IconButton filled grow icon="remove" size={22} label={less} onPress={onLess} />
      </View>
      <Txt variant="small" muted style={{ textAlign: 'center' }}>
        {label}
      </Txt>
    </View>
  );
}
