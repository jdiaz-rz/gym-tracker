// El renglón «Copia de seguridad» de Ajustes, que se abre ahí mismo: exportar, importar (reemplaza, con confirmación) y deshacer.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { type AutoBackup, getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { getProfile } from '@/db/profile';
import { getLock } from '@/db/backup-lock';
import { currentSummary, getBackupStatus, getSnapshotDate, importData, schemaVersion, undoImport } from '@/db/backup';
import { countPhotos, importPhotos } from '@/db/body-photos';
import { type Backup, type BackupSummary, PHOTO_TABLE, backupSummary, parseBackup } from '@/domain/backup';
import type { BackupLock, LockedBackup } from '@/domain/locked-backup';
import { localDate, shortDate } from '@/domain/logging';
import { clockText } from '@/domain/outing-reminder';
import { daysBetween } from '@/domain/records';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import {
  CAN_SAVE_TO_DEVICE,
  type ExportMode,
  exportBackup,
  folderLabel,
  pickBackupText,
  SAVES_TO_DOWNLOADS,
  savedFolder,
} from '@/ui/backup-files';
import { ImportPreview } from '@/ui/backup-import';
import { CAN_LOCK, lockedCopy } from '@/ui/backup-lock';
import { BackupLockRow, type LockStep, OpenLocked } from '@/ui/backup-lock-panels';
import { CAN_AUTO_BACKUP, runAutoBackup, useAutoBackupVersion } from '@/ui/auto-backup';
import { setFigure } from '@/ui/current-figure';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { checkConsent } from '@/ui/privacy-gate';
import { useRestTimer } from '@/ui/rest-timer';
import { askUnlock } from '@/ui/use-photo-lock';
import { type Fold, FoldRow, SettingRow } from '@/ui/setting-rows';

type Message = { text: string; warn?: boolean };

/** Días desde una fecha y hora guardada hasta hoy (0 = hoy). */
export function daysAgo(iso: string, today: string): number {
  return daysBetween(localDate(new Date(iso)), today);
}

export function BackupSection(fold: Fold) {
  const db = useSQLiteContext();
  const c = useTheme();
  const rest = useRestTimer();
  const t = useT();
  const b = t.backup;
  const web = Platform.OS === 'web';
  const today = localDate(new Date());
  /** Sin leer todavía: no se dice que falta. */
  const [read, setRead] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [now, setNow] = useState<BackupSummary | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [choosing, setChoosing] = useState(false);
  /** Cuántas fotos del cuerpo hay, y si van en esta copia: siempre empieza en que no. */
  const [bodyPhotos, setBodyPhotos] = useState(0);
  const [withPhotos, setWithPhotos] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [auto, setAuto] = useState<AutoBackup | null>(null);
  const [lock, setLock] = useState<BackupLock | null>(null);
  const [locking, setLocking] = useState<LockStep>(null);
  /** La copia con contraseña que se va a importar. */
  const [closed, setClosed] = useState<LockedBackup | null>(null);
  const [version, setVersion] = useState(0);
  const autoVersion = useAutoBackupVersion();

  useFocusEffect(
    useCallback(() => {
      if (version < 0 || autoVersion < 0) return;
      let alive = true;
      Promise.all([
        getBackupStatus(db, today),
        getSnapshotDate(db),
        savedFolder(db),
        getAutoBackup(db),
        getLock(db),
      ]).then(([s, snap, dir, a, l]) => {
        if (!alive) return;
        setLast(s.lastBackup);
        setSnapshot(snap);
        setFolder(dir);
        setAuto(a);
        setLock(l);
        setRead(true);
      });
      return () => {
        alive = false;
      };
    }, [db, today, version, autoVersion]),
  );
  const reload = () => setVersion((v) => v + 1);

  /** Tras importar o deshacer: el descanso y las pantallas vuelven a leer los datos. */
  const afterReplace = async (text: string) => {
    rest.refresh();
    setFigure((await getProfile(db)).sex);
    await checkConsent(db);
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
      if (withPhotos && !(await askUnlock())) return;
      const done = await exportBackup(db, mode, newFolder, withPhotos);
      if (done === null) return; // canceló al elegir la carpeta
      setChoosing(false);
      const where = web ? b.downloaded(done.name) : done.folder ? b.savedIn(done.folder, done.name) : b.ready;
      setMessage({ text: done.locked ? `${where} ${t.backupLock.goesLocked}` : where });
      reload();
    });

  /** En Android, "Exportar copia" abre las dos formas; en lo demás exporta directo, si no hay fotos que preguntar. */
  const onExportPress = () =>
    run(async () => {
      const photos = await countPhotos();
      setBodyPhotos(photos);
      setWithPhotos(false);
      if (CAN_SAVE_TO_DEVICE || photos) setChoosing(true);
      else await onExport('share');
    });

  const onPick = () =>
    run(async () => {
      setPending(null);
      setClosed(null);
      const text = await pickBackupText(db);
      if (text === null) return;
      const locked = lockedCopy(text, t);
      if (typeof locked === 'string') return setMessage({ text: locked, warn: true });
      setMessage(null);
      if (locked) setClosed(locked);
      else await preview(text);
    });

  /** Lee la copia, ya abierta, y la compara con lo que hay. */
  const preview = (text: string) =>
    run(async () => {
      setClosed(null);
      const parsed = parseBackup(text, await schemaVersion(db), t);
      if (!parsed.ok) return setMessage({ text: parsed.error, warn: true });
      setMessage(null);
      setNow(await currentSummary(db));
      setPending(parsed.backup);
    });

  const onImport = () =>
    run(async () => {
      if (!pending) return;
      await importData(db, pending, new Date().toISOString());
      await importPhotos(pending.tables[PHOTO_TABLE] ?? []);
      setPending(null);
      await afterReplace(b.imported);
    });

  const onUndo = () =>
    run(async () => {
      if (!confirmUndo) return setConfirmUndo(true);
      setConfirmUndo(false);
      if (await undoImport(db)) await afterReplace(b.undone);
    });

  const toggleAuto = () =>
    run(async () => {
      const on = !auto?.on;
      await setAutoBackup(db, on, new Date().toISOString());
      reload();
      if (on) await runAutoBackup(db);
    });

  // La más nueva, sea automática o de las que guarda la persona; de la automática también la hora.
  const autoLast = auto?.last && (!last || auto.last > last) ? auto.last : null;
  const newest = autoLast ?? last;
  const at = autoLast ? new Date(autoLast) : null;
  const ago = newest ? t.common.ago(daysAgo(newest, today)) : '';
  const lastText = at ? t.autoBackup.when(ago, clockText({ hour: at.getHours(), minute: at.getMinutes() }, t)) : ago;

  return (
    <FoldRow
      icon="export"
      title={t.settings.groups.backup}
      value={newest ? ago.charAt(0).toUpperCase() + ago.slice(1) : read ? t.settings.state.noBackup : undefined}
      warn={!newest}
      {...fold}>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.xs }}>
          <Txt style={{ fontWeight: '600', color: newest ? c.text : c.warning }}>
            {newest ? t.settings.detail.lastBackup(lastText) : t.settings.detail.noBackup}
          </Txt>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {b.onlyHere(web)}
          </Txt>
        </View>
        {CAN_AUTO_BACKUP && auto && !pending && !closed ? (
          <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border, paddingBottom: space.md }}>
            <SettingRow
              title={t.autoBackup.title}
              detail={auto.on ? t.autoBackup.on : t.autoBackup.off}
              on={auto.on === true}
              onPress={toggleAuto}
            />
            <Txt variant="small" style={{ color: auto.on && auto.failed ? c.warning : c.textMuted }}>
              {auto.on && auto.failed ? `${t.autoBackup.failed}. ${t.autoBackup.failedWhy}` : t.autoBackup.privacy}
            </Txt>
          </View>
        ) : null}
        {CAN_LOCK && read && !pending && !closed && !choosing ? (
          <BackupLockRow
            lock={lock}
            auto={auto?.on === true}
            step={locking}
            setStep={(step) => {
              setMessage(null);
              setLocking(step);
            }}
            onChange={reload}
            onMessage={(text) => setMessage({ text })}
          />
        ) : null}
        {closed ? (
          <OpenLocked file={closed} onOpen={preview} onCancel={() => setClosed(null)} />
        ) : pending && now ? (
          <ImportPreview
            date={localDate(new Date(pending.exportedAt))}
            now={now}
            copy={backupSummary(pending)}
            bodyPhotos={pending.tables[PHOTO_TABLE]?.length ?? 0}
            busy={busy}
            onReplace={onImport}
            onCancel={() => setPending(null)}
          />
        ) : choosing ? (
          <View style={{ padding: 14, borderRadius: 18, backgroundColor: c.panel }}>
            <Txt variant="subheading">{CAN_SAVE_TO_DEVICE ? b.where : b.export}</Txt>
            {bodyPhotos ? (
              <SettingRow
                icon="photo"
                title={t.bodyLog.backup.title(bodyPhotos)}
                detail={t.bodyLog.backup.hint}
                on={withPhotos}
                onPress={() => setWithPhotos(!withPhotos)}
              />
            ) : null}
            <ZoneContext value="panel">
              <View style={{ marginTop: space.md, gap: space.sm }}>
                <Button
                  icon="export"
                  title={web ? b.export : b.share}
                  disabled={busy}
                  onPress={() => onExport('share')}
                />
                {CAN_SAVE_TO_DEVICE ? (
                  <Button
                    kind="secondary"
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
                ) : null}
                {folder ? (
                  <Button
                    kind="secondary"
                    title={b.changeFolder}
                    disabled={busy}
                    onPress={() => onExport('device', true)}
                  />
                ) : null}
              </View>
            </ZoneContext>
            {CAN_SAVE_TO_DEVICE ? (
              <Txt variant="small" muted style={{ marginTop: space.md }}>
                {folder || SAVES_TO_DOWNLOADS ? b.folderHint : b.firstTime}
              </Txt>
            ) : null}
            <View style={{ marginTop: space.xs, marginBottom: -space.sm }}>
              <TextButton title={t.common.cancel} onPress={() => setChoosing(false)} />
            </View>
          </View>
        ) : locking ? null : (
          <View style={{ gap: space.sm }}>
            <Button title={b.export} icon="export" disabled={busy} onPress={onExportPress} />
            <Button kind="secondary" icon="import" title={b.import} disabled={busy} onPress={onPick} />
          </View>
        )}

        {message ? (
          <Txt
            variant="small"
            style={{ color: message.warn ? c.warning : c.textMuted }}
            accessibilityLiveRegion="polite">
            {message.text}
          </Txt>
        ) : null}

        {snapshot && !pending && !choosing && !closed && !locking ? (
          <Button
            kind="secondary"
            disabled={busy}
            title={confirmUndo ? b.undoAgain : b.undo(shortDate(localDate(new Date(snapshot)), t))}
            onPress={onUndo}
          />
        ) : null}
      </View>
    </FoldRow>
  );
}
