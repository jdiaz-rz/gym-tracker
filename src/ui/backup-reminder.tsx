// Tarjeta discreta en Hoy: si pasaron 14 días con series nuevas sin copia, ofrece hacerla. También pregunta una vez por
// la automática y avisa si no se pudo guardar; con ella prendida, cada 30 días recuerda guardar una fuera del celular.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type AutoBackup, getAutoBackup } from '@/db/auto-backup';
import { type BackupStatus, getBackupStatus, hasTrained, snoozeReminder } from '@/db/backup';
import { SNOOZE_DAYS } from '@/domain/backup';
import { addDays, weekdayOfDate } from '@/domain/week';
import { ZoneContext, space, touch, useTheme } from '@/theme';
import { CAN_AUTO_BACKUP, useAutoBackupVersion } from '@/ui/auto-backup';
import { AskAutoBackup, AutoBackupFailed } from '@/ui/auto-backup-cards';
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
  const [status, setStatus] = useState<BackupStatus | null>(null);
  const [auto, setAuto] = useState<AutoBackup | null>(null);
  const [asking, setAsking] = useState(false);
  /** Recién respondida: dice cómo quedó hasta que se cierre o se cambie de pantalla. */
  const [answered, setAnswered] = useState(false);
  const version = useAutoBackupVersion();
  const [reads, setReads] = useState(0);
  /** Hasta cuándo se dejó para después, recién tocado «Ahora no». */
  const [later, setLater] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Cambian al guardar la automática o al esconder su aviso, y se vuelve a leer.
      if (version < 0 || reads < 0) return;
      let alive = true;
      Promise.all([getBackupStatus(db, today), getAutoBackup(db), hasTrained(db)]).then(([s, a, trained]) => {
        if (!alive) return;
        setStatus(s);
        setAuto(a);
        setAsking(CAN_AUTO_BACKUP && a.on === null && trained);
      });
      return () => {
        alive = false;
      };
    }, [db, today, version, reads]),
  );

  useFocusEffect(useCallback(() => () => setAnswered(false), []));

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
  if (asking || answered)
    return (
      <AskAutoBackup
        onAnswer={(keep) => {
          setAnswered(keep);
          setReads((n) => n + 1);
        }}
        onEnd={() => setAnswered(false)}
      />
    );
  if (CAN_AUTO_BACKUP && auto?.on && auto.failed) return <AutoBackupFailed onEnd={() => setReads((n) => n + 1)} />;
  if (!status?.remind) return null;
  const { outside } = status;
  const k = t.autoBackup;

  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="export" size={34} />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {outside ? k.outside : t.backup.reminderTitle}
          </Txt>
          <Txt style={{ color: c.textSoft }}>
            {outside
              ? outside.shared
                ? k.outsideLast(t.common.ago(daysAgo(outside.shared, today)))
                : k.outsideNone
              : status.lastBackup
                ? t.backup.reminderLast(t.common.ago(daysAgo(status.lastBackup, today)))
                : t.backup.reminderNone}
          </Txt>
          <Txt variant="small" muted>
            {outside ? k.outsideWhy : t.backup.reminderWhy}
          </Txt>
        </View>
      </View>
      {error ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {error}
        </Txt>
      ) : null}
      <ZoneContext value="panel">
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
      </ZoneContext>
    </Card>
  );
}
