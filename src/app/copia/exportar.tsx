// Exportar una copia: con qué va y a dónde.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { countPhotos } from '@/db/body-photos';
import { useT } from '@/i18n';
import { space } from '@/theme';
import {
  CAN_SAVE_TO_DEVICE,
  type ExportMode,
  SAVES_TO_DOWNLOADS,
  exportBackup,
  folderLabel,
  savedFolder,
} from '@/ui/backup-files';
import { Alert } from '@/ui/cloud-pieces';
import { leaveNote } from '@/ui/copy-handoff';
import { Page } from '@/ui/page';
import { Button, Txt } from '@/ui/primitives';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';
import { askUnlock } from '@/ui/use-photo-lock';

export default function ExportScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const b = t.backup;
  const web = Platform.OS === 'web';
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<string | null>(null);
  /** Cuántas fotos del cuerpo hay, y si van en esta copia: siempre empieza en que no. */
  const [photos, setPhotos] = useState(0);
  const [withPhotos, setWithPhotos] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([countPhotos(), savedFolder(db)])
      .then(([n, dir]) => {
        if (!alive) return;
        setPhotos(n);
        setFolder(dir);
      })
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);

  const save = async (mode: ExportMode, newFolder = false) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (withPhotos && !(await askUnlock())) return;
      const done = await exportBackup(db, mode, newFolder, withPhotos);
      if (!done) return; // canceló al elegir la carpeta
      const where = web ? b.downloaded(done.name) : done.folder ? b.savedIn(done.folder, done.name) : b.ready;
      leaveNote(done.locked ? `${where} ${t.backupLock.goesLocked}` : where);
      router.dismissTo('/copia');
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  const here = SAVES_TO_DOWNLOADS ? b.folders.Download : folder && folderLabel(folder, t);
  return (
    <Page
      title={b.export}
      text={CAN_SAVE_TO_DEVICE ? b.where : undefined}
      foot={
        <>
          <Button icon="share" title={web ? b.export : b.share} disabled={busy} onPress={() => save('share')} />
          {CAN_SAVE_TO_DEVICE ? (
            <Button
              kind="secondary"
              icon="phone"
              title={here ? b.onDeviceIn(here) : b.onDevice}
              disabled={busy}
              onPress={() => save('device')}
            />
          ) : null}
          {folder ? (
            <Button kind="secondary" title={b.changeFolder} disabled={busy} onPress={() => save('device', true)} />
          ) : null}
        </>
      }>
      {photos ? (
        <RowsCard style={{ marginTop: 18, paddingVertical: 0 }}>
          <SettingRow
            icon="photo"
            title={t.bodyLog.backup.title(photos)}
            detail={t.bodyLog.backup.hint}
            on={withPhotos}
            onPress={() => setWithPhotos(!withPhotos)}
          />
        </RowsCard>
      ) : null}
      {CAN_SAVE_TO_DEVICE ? (
        <Txt variant="small" muted style={{ marginTop: 14 }}>
          {here ? b.folderHint : b.firstTime}
        </Txt>
      ) : null}
      {problem ? (
        <View style={{ marginTop: space.lg }}>
          <Alert>{problem}</Alert>
        </View>
      ) : null}
    </Page>
  );
}
