// Tarjeta discreta en Hoy: si pasaron 14 días con series nuevas sin copia, ofrece hacerla.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getBackupStatus, snoozeReminder } from '@/db/backup';
import { SNOOZE_DAYS } from '@/domain/backup';
import { localDate } from '@/domain/logging';
import { addDays } from '@/domain/week';
import { space, useTheme } from '@/theme';
import { exportBackup } from '@/ui/backup-files';
import { useT } from '@/i18n';
import { daysAgo } from '@/ui/backup-section';
import { Button, Card, Txt } from '@/ui/primitives';

export function BackupReminder() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const today = localDate(new Date());
  const [status, setStatus] = useState<{ remind: boolean; lastBackup: string | null } | null>(null);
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

  if (done) {
    return (
      <Txt variant="small" muted style={{ marginTop: space.lg }}>
        Copia lista: {done}. Guárdala fuera del celular (Drive, tu correo).
      </Txt>
    );
  }
  if (!status?.remind) return null;

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name="cloud-upload-outline" size={20} color={c.textMuted} />
        <Txt style={{ fontWeight: '700', flex: 1 }}>{t.backup.reminderTitle}</Txt>
      </View>
      <Txt variant="small" muted>
        {status.lastBackup
          ? t.backup.reminderLast(t.common.ago(daysAgo(status.lastBackup, today)))
          : t.backup.reminderNone}{' '}
        {t.backup.reminderWhy}
      </Txt>
      {error ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {error}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            title={t.backup.reminderDo}
            onPress={async () => {
              try {
                const done = await exportBackup(db);
                if (done) setDone(done.name);
              } catch (e) {
                setError(t.common.couldNot(e instanceof Error ? e.message : String(e)));
              }
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            kind="secondary"
            title={t.backup.notNow}
            onPress={async () => {
              await snoozeReminder(db, addDays(today, SNOOZE_DAYS));
              setStatus({ ...status, remind: false });
            }}
          />
        </View>
      </View>
    </Card>
  );
}
