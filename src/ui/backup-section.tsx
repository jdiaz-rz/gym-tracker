// Sección "Copia de seguridad" de Ajustes: exportar, importar (reemplaza, con confirmación) y deshacer.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { getBackupStatus, getSnapshotDate, importData, schemaVersion, undoImport } from '@/db/backup';
import { type Backup, backupSummary, parseBackup } from '@/domain/backup';
import { localDate, shortDate } from '@/domain/logging';
import { daysBetween } from '@/domain/records';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import {
  CAN_SAVE_TO_DEVICE,
  type ExportMode,
  exportBackup,
  folderLabel,
  pickBackupText,
  SAVES_TO_DOWNLOADS,
  savedFolder,
} from '@/ui/backup-files';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

type Message = { text: string; warn?: boolean };

/** Días desde una fecha y hora guardada hasta hoy (0 = hoy). */
export function daysAgo(iso: string, today: string): number {
  return daysBetween(localDate(new Date(iso)), today);
}

export function BackupSection() {
  const db = useSQLiteContext();
  const c = useTheme();
  const rest = useRestTimer();
  const t = useT();
  const b = t.backup;
  const web = Platform.OS === 'web';
  const today = localDate(new Date());
  const [last, setLast] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (version < 0) return;
      let alive = true;
      Promise.all([getBackupStatus(db, today), getSnapshotDate(db), savedFolder(db)]).then(([s, snap, dir]) => {
        if (!alive) return;
        setLast(s.lastBackup);
        setSnapshot(snap);
        setFolder(dir);
      });
      return () => {
        alive = false;
      };
    }, [db, today, version]),
  );
  const reload = () => setVersion((v) => v + 1);

  /** Tras importar o deshacer: el descanso y las pantallas vuelven a leer los datos. */
  const afterReplace = async (text: string) => {
    rest.refresh();
    setMessage({ text });
    reload();
    if (Platform.OS === 'web') setTimeout(() => window.location.reload(), 1500);
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setMessage({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), warn: true });
    } finally {
      setBusy(false);
    }
  };

  const onExport = (mode: ExportMode, newFolder = false) =>
    run(async () => {
      const done = await exportBackup(db, mode, newFolder);
      if (done === null) return; // canceló al elegir la carpeta
      setChoosing(false);
      setMessage({
        text: web ? b.downloaded(done.name) : done.folder ? b.savedIn(done.folder, done.name) : b.ready,
      });
      reload();
    });

  /** En Android, "Exportar copia" abre las dos formas; en lo demás exporta directo. */
  const onExportPress = () => (CAN_SAVE_TO_DEVICE ? setChoosing((v) => !v) : onExport('share'));

  const onPick = () =>
    run(async () => {
      setPending(null);
      const text = await pickBackupText(db);
      if (text === null) return;
      const parsed = parseBackup(text, await schemaVersion(db), t);
      if (!parsed.ok) return setMessage({ text: parsed.error, warn: true });
      setMessage(null);
      setPending(parsed.backup);
    });

  const onImport = () =>
    run(async () => {
      if (!pending) return;
      await importData(db, pending, new Date().toISOString());
      setPending(null);
      await afterReplace(b.imported);
    });

  const onUndo = () =>
    run(async () => {
      if (!confirmUndo) return setConfirmUndo(true);
      setConfirmUndo(false);
      if (await undoImport(db)) await afterReplace(b.undone);
    });

  const summary = pending ? backupSummary(pending) : null;

  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 14, marginBottom: space.xs }}>
        <Icon name={last ? 'check' : 'urgent'} size={28} color={last ? c.text : c.warning} mono={!last} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt variant="subheading" style={{ color: last ? c.text : c.warning }}>
            {last ? t.settings.detail.lastBackup(t.common.ago(daysAgo(last, today))) : t.settings.detail.noBackup}
          </Txt>
          <Txt variant="small" muted>
            {b.onlyHere(web)}
          </Txt>
        </View>
      </View>
      <Button
        title={choosing ? t.common.cancel : b.export}
        icon={choosing ? undefined : 'export'}
        kind={choosing ? 'secondary' : 'primary'}
        disabled={busy}
        onPress={onExportPress}
      />
      {choosing ? (
        <View
          style={{
            backgroundColor: c.surfaceRaised,
            borderRadius: radius.md,
            padding: 14,
            gap: space.sm,
          }}>
          <Txt style={{ fontWeight: '600' }}>{b.where}</Txt>
          <Button
            title={
              SAVES_TO_DOWNLOADS
                ? b.onDeviceIn(b.folders.Download)
                : folder
                  ? b.onDeviceIn(folderLabel(folder, t))
                  : b.onDevice
            }
            disabled={busy}
            onPress={() => onExport('device')}
          />
          <Button kind="secondary" title={b.share} disabled={busy} onPress={() => onExport('share')} />
          <Txt variant="small" muted>
            {folder || SAVES_TO_DOWNLOADS ? b.folderHint : b.firstTime}
          </Txt>
          {folder ? (
            <Button kind="secondary" title={b.changeFolder} disabled={busy} onPress={() => onExport('device', true)} />
          ) : null}
        </View>
      ) : (
        <Button kind="secondary" icon="import" title={b.import} disabled={busy} onPress={onPick} />
      )}

      {summary && pending ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '600' }}>{b.copyOf(shortDate(localDate(new Date(pending.exportedAt)), t))}</Txt>
          <Txt variant="small" muted>
            {b.summary(summary.sets, summary.sessions)}
            {summary.lastSession ? b.lastSession(shortDate(summary.lastSession, t)) : ''}
            {summary.goals ? b.goals(summary.goals) : ''}
            {summary.photos ? b.photos(summary.photos) : ''}
            {summary.outings ? b.outings(summary.outings) : ''}.
          </Txt>
          <Txt variant="small" style={{ color: c.warning }}>
            {b.replacesAll(web)}
          </Txt>
          <Button title={b.replace} disabled={busy} onPress={onImport} />
          <Button kind="secondary" title={t.common.cancel} disabled={busy} onPress={() => setPending(null)} />
        </View>
      ) : null}

      {message ? (
        <Txt variant="small" style={{ color: message.warn ? c.warning : c.textMuted }} accessibilityLiveRegion="polite">
          {message.text}
        </Txt>
      ) : null}

      {snapshot ? (
        <Button
          kind="secondary"
          disabled={busy}
          title={confirmUndo ? b.undoAgain : b.undo(shortDate(localDate(new Date(snapshot)), t))}
          onPress={onUndo}
        />
      ) : null}
    </Card>
  );
}
