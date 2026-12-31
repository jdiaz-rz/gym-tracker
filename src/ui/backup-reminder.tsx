// Aviso en Hoy: si pasaron 14 días con series nuevas sin copia, ofrece hacerla. También pregunta una vez por
// la automática y avisa si no se pudo guardar; con ella prendida, cada 30 días recuerda guardar una fuera del celular.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type AutoBackup, getAutoBackup } from '@/db/auto-backup';
import { type BackupStatus, getBackupStatus, hasTrained, snoozeReminder } from '@/db/backup';
import { SNOOZE_DAYS } from '@/domain/backup';
import { addDays, weekdayOfDate } from '@/domain/week';
import { useTheme } from '@/theme';
import { useAutoBackupVersion } from '@/ui/auto-backup';
import { AskAutoBackup, AutoBackupFailed } from '@/ui/auto-backup-cards';
import { CAN_AUTO_BACKUP } from '@/ui/auto-place';
import { exportBackup } from '@/ui/backup-files';
import { useT } from '@/i18n';
import { daysAgo } from '@/ui/backup-section';
import { Notice, NoticeSlot, NoticeText, Pair } from '@/ui/notices';
import { Button, Txt } from '@/ui/primitives';
import { UndoLine } from '@/ui/undo-line';
import { useToday } from '@/ui/use-today';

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
  const [done, setDone] = useState(false);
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

  // Lo que ya quedó se quita al cambiar de pantalla.
  useFocusEffect(
    useCallback(
      () => () => {
        setAnswered(false);
        setDone(false);
      },
      [],
    ),
  );

  if (later) {
    return (
      <NoticeSlot id="copia">
        <UndoLine
          text={t.backup.reminderAgain(t.common.weekdays[weekdayOfDate(later)])}
          onUndo={async () => {
            await snoozeReminder(db, null);
            setLater(null);
          }}
        />
      </NoticeSlot>
    );
  }
  if (done)
    return <Notice id="copia" icon="export" done title={t.backup.reminderDone} detail={t.backup.reminderKeep} />;
  if (asking || answered)
    return (
      <AskAutoBackup
        onAnswer={(keep) => {
          setAnswered(keep);
          setReads((n) => n + 1);
        }}
      />
    );
  if (CAN_AUTO_BACKUP && auto?.on && auto.failed) return <AutoBackupFailed onEnd={() => setReads((n) => n + 1)} />;
  if (!status?.remind) return null;
  const { outside } = status;
  const k = t.autoBackup;

  return (
    <Notice
      id="copia"
      icon={outside ? 'share' : 'export'}
      title={outside ? k.outside : t.backup.reminderTitle}
      detail={
        outside
          ? outside.shared
            ? k.outsideLast(t.common.ago(daysAgo(outside.shared, today)))
            : k.outsideNone
          : status.lastBackup
            ? t.backup.reminderLast(t.common.ago(daysAgo(status.lastBackup, today)))
            : t.backup.reminderNone
      }>
      <NoticeText>{outside ? k.outsideWhy : t.backup.reminderWhy}</NoticeText>
      {error ? <Txt style={{ color: c.warning }}>{error}</Txt> : null}
      <Pair>
        <Button
          title={t.backup.reminderDo}
          onPress={async () => {
            try {
              const copy = await exportBackup(db);
              if (copy) setDone(true);
            } catch (e) {
              setError(t.common.couldNot(e instanceof Error ? e.message : String(e)));
            }
          }}
        />
        <Button
          kind="secondary"
          title={t.backup.notNow}
          onPress={async () => {
            const until = addDays(today, SNOOZE_DAYS);
            await snoozeReminder(db, until);
            setLater(until);
          }}
        />
      </Pair>
    </Notice>
  );
}
