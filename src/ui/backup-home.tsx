// «Copia de seguridad»: cómo va, la automática, la contraseña y las que se hacen a mano.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { type AutoBackup, getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { getAutoFolder } from '@/db/auto-folder';
import { type BackupStatus, getBackupStatus, getSnapshotDate, schemaVersion, undoImport } from '@/db/backup';
import { getLock } from '@/db/backup-lock';
import { countPhotos } from '@/db/body-photos';
import { type CloudState, getCloudState } from '@/db/cloud-code';
import { parseBackup } from '@/domain/backup';
import type { BackupLock } from '@/domain/locked-backup';
import { localDate, shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { accountDetail } from '@/ui/account';
import { runAutoBackup, useAutoBackupVersion } from '@/ui/auto-backup';
import { CAN_AUTO_BACKUP, PICKS_FOLDER, folderPath } from '@/ui/auto-place';
import { CAN_SAVE_TO_DEVICE, exportBackup, pickBackupText } from '@/ui/backup-files';
import { CAN_LOCK, lockedCopy, stopLocking } from '@/ui/backup-lock';
import { afterReplace } from '@/ui/backup-replaced';
import { CAN_ENTER } from '@/ui/cloud-enter';
import { Alert, StatusCard } from '@/ui/cloud-pieces';
import { Confirm } from '@/ui/confirm';
import { keepPicked, takeNote } from '@/ui/copy-handoff';
import { capital, copyWhen, daysAgo, newestFile } from '@/ui/copy-when';
import { Page } from '@/ui/page';
import { Button, SectionLabel, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

import type { PickedFolder } from '../../modules/copy-folder';

type Shown = {
  status: BackupStatus;
  auto: AutoBackup;
  folder: PickedFolder | null;
  lock: BackupLock | null;
  /** Cuándo se importó, si todavía se puede deshacer. */
  snapshot: string | null;
  cloud: CloudState;
};
const FLAT = { marginTop: space.sm, paddingVertical: 0 } as const;

export function BackupHome() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const b = t.backup;
  const k = t.autoBackup;
  const l = t.backupLock;
  const rest = useRestTimer();
  const today = localDate(new Date());
  const [s, setS] = useState<Shown | null>(null);
  const [message, setMessage] = useState<{ text: string; warn?: boolean } | null>(null);
  const [busy, setBusy] = useBusy();
  const [unlocking, setUnlocking] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [reads, setReads] = useState(0);
  const version = useAutoBackupVersion();
  const fail = useFail();

  useFocusEffect(
    useCallback(() => {
      // Cambian al guardar la automática y con cada cosa que se hace aquí.
      if (version < 0 || reads < 0) return;
      let alive = true;
      Promise.all([
        getBackupStatus(db, today),
        getAutoBackup(db),
        getAutoFolder(db),
        getLock(db),
        getSnapshotDate(db),
        getCloudState(db),
      ])
        .then(
          ([status, auto, folder, lock, snapshot, cloud]) =>
            alive && setS({ status, auto, folder, lock, snapshot, cloud }),
        )
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, today, version, reads, fail]),
  );
  // Lo que dejó dicho la pantalla de la que se vuelve.
  useFocusEffect(
    useCallback(() => {
      const note = takeNote();
      if (note) setMessage({ text: note });
    }, []),
  );

  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await task();
    } catch (e) {
      setMessage({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), warn: true });
    } finally {
      setBusy(false);
      setReads((n) => n + 1);
    }
  };
  const send = () =>
    run(async () => {
      const done = await exportBackup(db);
      if (!done) return;
      const where = Platform.OS === 'web' ? b.downloaded(done.name) : b.ready;
      setMessage({ text: done.locked ? `${where} ${l.goesLocked}` : where });
    });
  /** Si hay algo que decidir se abre su pantalla; si no, sale de una. */
  const onExport = async () => {
    if (CAN_SAVE_TO_DEVICE || (await countPhotos().catch(() => 0))) router.push('/copia/exportar');
    else await send();
  };
  const onImport = () =>
    run(async () => {
      const text = await pickBackupText(db);
      if (text === null) return;
      const closed = lockedCopy(text, t);
      if (typeof closed === 'string') return setMessage({ text: closed, warn: true });
      if (closed) keepPicked({ closed });
      else {
        const parsed = parseBackup(text, await schemaVersion(db), t);
        if (!parsed.ok) return setMessage({ text: parsed.error, warn: true });
        keepPicked({ backup: parsed.backup });
      }
      router.push('/copia/importar');
    });
  const onUndo = () =>
    run(async () => {
      if (!undoing) return setUndoing(true);
      setUndoing(false);
      if (!(await undoImport(db))) return;
      await afterReplace(db, rest.refresh);
      setMessage({ text: b.undone });
    });
  const toggleAuto = () =>
    run(async () => {
      if (!s) return;
      const on = s.auto.on !== true;
      if (on && PICKS_FOLDER && !s.folder) return router.push('/copia/carpeta');
      await setAutoBackup(db, on, new Date().toISOString());
      if (on) await runAutoBackup(db);
    });

  if (!s) return <Page title={t.settings.groups.backup} />;
  const { status, auto, folder, lock, snapshot, cloud } = s;
  const on = auto.on === true;
  const failed = on && auto.failed;
  const newest = newestFile(status.lastBackup, auto);
  const place = PICKS_FOLDER ? folder && folderPath(folder, t) : k.downloads;
  const inCloud = cloud.last && copyWhen(cloud.last, today, t);
  const shared = status.outside?.shared ?? null;
  return (
    <Page title={t.settings.groups.backup}>
      <StatusCard
        icon={failed || !(newest || inCloud) ? 'urgent' : newest ? 'export' : 'cloud'}
        gray={failed || !(newest || inCloud)}
        warn={!newest && !inCloud}
        title={newest ? capital(copyWhen(newest.at, today, t)) : inCloud ? t.account.saved : b.none}
        text={
          newest
            ? newest.auto && place
              ? b.lastIn(place)
              : b.lastByHand
            : inCloud
              ? t.account.savedWhen(inCloud)
              : b.noneWhy
        }>
        {failed ? (
          <>
            <Alert>{`${k.failed}. ${k.failedWhy}`}</Alert>
            <Button title={k.retry} disabled={busy} onPress={() => run(() => runAutoBackup(db))} />
          </>
        ) : newest && status.onlyHere ? (
          <View style={{ paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border, gap: space.md }}>
            <Txt style={{ color: c.textSoft }}>{b.here(shared && t.common.ago(daysAgo(shared, today)))}</Txt>
            <Button kind="secondary" icon="share" title={b.send} disabled={busy} onPress={send} />
          </View>
        ) : null}
      </StatusCard>
      {message ? (
        <Txt
          variant="small"
          style={{ marginTop: space.md, color: message.warn ? c.warning : c.textSoft }}
          accessibilityLiveRegion="polite">
          {message.text}
        </Txt>
      ) : null}

      {CAN_AUTO_BACKUP ? (
        <RowsCard style={FLAT}>
          <SettingRow icon="ordered" title={k.title} detail={on ? k.on : k.off} on={on} onPress={toggleAuto} />
          {on && place && PICKS_FOLDER ? (
            <SettingRow icon="folder" title={k.folder} detail={place} onPress={() => router.push('/copia/carpeta')} />
          ) : null}
        </RowsCard>
      ) : null}
      {CAN_LOCK ? (
        <RowsCard style={FLAT}>
          <SettingRow
            icon="lock"
            title={l.title}
            detail={lock ? l.on : l.off}
            on={lock !== null}
            onPress={() => (lock ? setUnlocking(true) : router.push('/copia/clave'))}
          />
          {lock ? (
            <SettingRow
              icon="edit"
              title={l.change}
              detail={lock.hint ? l.hintIs(lock.hint) : l.changeHint}
              onPress={() => router.push('/copia/clave')}
            />
          ) : null}
        </RowsCard>
      ) : null}
      {lock ? null : (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.privacy}
        </Txt>
      )}

      <SectionLabel>{b.byHand}</SectionLabel>
      <RowsCard style={{ paddingVertical: 0 }}>
        <SettingRow icon="export" title={b.export} detail={b.exportHint} onPress={onExport} />
        <SettingRow icon="import" title={b.import} detail={b.importHint} onPress={onImport} />
        {snapshot ? (
          <SettingRow
            plain
            icon="history"
            title={undoing ? b.undoAgain : b.undo(shortDate(localDate(new Date(snapshot)), t))}
            onPress={onUndo}
          />
        ) : null}
      </RowsCard>
      {CAN_ENTER ? (
        <RowsCard style={FLAT}>
          <SettingRow
            icon="cloud"
            title={b.cloud}
            detail={cloud.user ? accountDetail(cloud, today, t) : b.cloudHint}
            onPress={() => router.push('/cuenta')}
          />
        </RowsCard>
      ) : null}

      {unlocking ? (
        <Confirm
          sheet
          text={l.stop}
          note={l.stopText}
          yes={l.stopYes}
          onYes={() => {
            setUnlocking(false);
            run(async () => {
              await stopLocking(db);
              setMessage({ text: l.stopped });
              // Con la nueva, sin esperar a que se salga de la app.
              runAutoBackup(db);
            });
          }}
          onNo={() => setUnlocking(false)}
        />
      ) : null}
    </Page>
  );
}
