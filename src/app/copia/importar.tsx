// Importar una copia: la abre si tiene contraseña, la compara con lo que hay y la reemplaza.
import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { currentSummary, importData, schemaVersion } from '@/db/backup';
import { importPhotos } from '@/db/body-photos';
import { type BackupSummary, PHOTO_TABLE, backupSummary, parseBackup } from '@/domain/backup';
import { localDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { ImportPreview } from '@/ui/backup-import';
import { OpenLocked } from '@/ui/backup-password';
import { afterReplace } from '@/ui/backup-replaced';
import { Alert } from '@/ui/cloud-pieces';
import { keepPicked, leaveNote, pickedCopy } from '@/ui/copy-handoff';
import { Page } from '@/ui/page';
import { Button } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { useCameFrom } from '@/ui/screen-header';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

export default function ImportScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const b = t.backup;
  const rest = useRestTimer();
  const back = useCameFrom('copia/importar');
  const [copy, setCopy] = useState(pickedCopy);
  const [now, setNow] = useState<BackupSummary | null>(null);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<string | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    currentSummary(db)
      .then((s) => alive && setNow(s))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);
  // Lleva todos los datos: no se queda en la memoria al salir de aquí.
  useEffect(() => () => keepPicked(null), []);

  const open = async (text: string) => {
    const parsed = parseBackup(text, await schemaVersion(db), t);
    if (parsed.ok) return setCopy({ backup: parsed.backup });
    leaveNote(parsed.error);
    back.onPress();
  };
  // Al recargar la página ya no hay archivo.
  if (!copy) return <Redirect href="/copia" />;
  if ('closed' in copy) return <OpenLocked file={copy.closed} onOpen={open} onCancel={back.onPress} />;

  const { backup } = copy;
  const replace = async () => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await importData(db, backup, new Date().toISOString());
      await importPhotos(backup.tables[PHOTO_TABLE] ?? []);
      await afterReplace(db, rest.refresh);
      leaveNote(b.imported);
      router.dismissTo('/copia');
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page
      back={back}
      title={b.import}
      foot={
        <>
          <Button title={b.replace} disabled={busy || !now} onPress={replace} />
          <Button kind="secondary" title={t.common.cancel} disabled={busy} onPress={back.onPress} />
        </>
      }>
      {now ? (
        <ImportPreview
          date={localDate(new Date(backup.exportedAt))}
          now={now}
          copy={backupSummary(backup)}
          bodyPhotos={backup.tables[PHOTO_TABLE]?.length ?? 0}
        />
      ) : null}
      {problem ? (
        <View style={{ marginTop: space.lg }}>
          <Alert>{problem}</Alert>
        </View>
      ) : null}
    </Page>
  );
}
