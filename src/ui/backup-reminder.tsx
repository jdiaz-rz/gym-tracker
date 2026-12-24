// Tarjeta discreta en Hoy: si pasaron 14 días con series nuevas sin copia, ofrece hacerla.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getBackupStatus, snoozeReminder } from '@/db/backup';
import { SNOOZE_DAYS } from '@/domain/backup';
import { addDays, weekdayOfDate } from '@/domain/week';
import { FocusPanelContext, space, touch, useTheme } from '@/theme';
import { exportBackup } from '@/ui/backup-files';
import { useT } from '@/i18n';
import { daysAgo } from '@/ui/backup-section';
import { TextButton } from '@/ui/pieces';
import { Button, Card, CheckMark, SmallButton, Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';
import { Icon } from '@/ui/icon';

export function BackupReminder() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const today = useToday();
  const [status, setStatus] = useState<{ remind: boolean; lastBackup: string | null } | null>(null);
  /** Hasta cuándo se dejó para después, recién tocado «Ahora no». */
  const [later, setLater] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getBackupStatus(db, today).then((s) => alive && setStatus(s));
      return () => {
        alive = false;
      };
    }, [db, today]),
  );

  if (later) {
    return (
      <View
        style={{ marginTop: space.sm, minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Txt variant="small" muted style={{ flex: 1 }}>
          {t.backup.reminderAgain(t.common.weekdays[weekdayOfDate(later)])}
        </Txt>
        <TextButton
          small
          title={t.today.screen.undo}
          onPress={async () => {
            await snoozeReminder(db, null);
            setLater(null);
          }}
        />
      </View>
    );
  }
  if (done) {
    return (
      <Card style={{ marginTop: space.lg, paddingTop: 20, padding: space.lg }}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 14 }}>
          <CheckMark on size={34} />
          <View style={{ flex: 1, gap: 6 }}>
            <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
              {t.backup.reminderDone}
            </Txt>
            <Txt style={{ color: c.textSoft }}>{done}</Txt>
            <Txt variant="small" muted>
              {t.backup.reminderKeep}
            </Txt>
          </View>
        </View>
        <View style={{ marginTop: space.lg }}>
          <Button
            kind="secondary"
            title={t.backup.close}
            onPress={() => {
              setDone(null);
              setStatus(null);
            }}
          />
        </View>
      </Card>
    );
  }
  if (!status?.remind) return null;

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="export" size={34} />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {t.backup.reminderTitle}
          </Txt>
          <Txt style={{ color: c.textSoft }}>
            {status.lastBackup
              ? t.backup.reminderLast(t.common.ago(daysAgo(status.lastBackup, today)))
              : t.backup.reminderNone}
          </Txt>
          <Txt variant="small" muted>
            {t.backup.reminderWhy}
          </Txt>
        </View>
      </View>
      {error ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {error}
        </Txt>
      ) : null}
      <FocusPanelContext value={true}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SmallButton
            grow
            accent
            title={t.backup.reminderDo}
            onPress={async () => {
              try {
                const copy = await exportBackup(db);
                if (copy) setDone(copy.name);
              } catch (e) {
                setError(t.common.couldNot(e instanceof Error ? e.message : String(e)));
              }
            }}
          />
          <SmallButton
            grow
            title={t.backup.notNow}
            onPress={async () => {
              const until = addDays(today, SNOOZE_DAYS);
              await snoozeReminder(db, until);
              setLater(until);
            }}
          />
        </View>
      </FocusPanelContext>
    </Card>
  );
}
