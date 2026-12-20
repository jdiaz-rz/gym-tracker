// Sección "Copia de seguridad" de Ajustes: exportar, importar (reemplaza, con confirmación) y deshacer.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { getBackupStatus, getSnapshotDate, importData, schemaVersion, undoImport } from '@/db/backup';
import { getSetting } from '@/db/settings';
import { type Backup, backupSummary, parseBackup } from '@/domain/backup';
import { localDate, shortDate } from '@/domain/logging';
import { daysBetween } from '@/domain/records';
import { space, useTheme } from '@/theme';
import {
  CAN_SAVE_TO_DEVICE,
  type ExportMode,
  exportBackup,
  folderLabel,
  pickBackupText,
  savedFolder,
} from '@/ui/backup-files';
import { Button, Card, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

type Message = { text: string; warn?: boolean };

/** "hoy", "ayer", "hace 5 días". */
export function agoText(iso: string, today: string): string {
  const n = daysBetween(localDate(new Date(iso)), today);
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`;
}

export function BackupSection() {
  const db = useSQLiteContext();
  const c = useTheme();
  const rest = useRestTimer();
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
    const auto = await getSetting(db, 'rest_autostart');
    rest.setAutostart(auto !== '0');
    setMessage({ text });
    reload();
    if (Platform.OS === 'web') setTimeout(() => window.location.reload(), 1500);
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setMessage({ text: `No se pudo: ${e instanceof Error ? e.message : String(e)}`, warn: true });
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
        text:
          Platform.OS === 'web'
            ? `Se descargó ${done.name}. Guárdalo en un lugar seguro (Drive, tu correo…).`
            : done.folder
              ? `Se guardó ${done.name} en ${done.folder}.`
              : `Copia lista: ${done.name}. Guárdala en Drive o envíatela para no perderla.`,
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
      const parsed = parseBackup(text, await schemaVersion(db));
      if (!parsed.ok) return setMessage({ text: parsed.error, warn: true });
      setMessage(null);
      setPending(parsed.backup);
    });

  const onImport = () =>
    run(async () => {
      if (!pending) return;
      await importData(db, pending, new Date().toISOString());
      setPending(null);
      await afterReplace(
        'Listo: tus datos ahora son los de la copia. Si te equivocaste, puedes deshacerlo aquí abajo.',
      );
    });

  const onUndo = () =>
    run(async () => {
      if (!confirmUndo) return setConfirmUndo(true);
      setConfirmUndo(false);
      if (await undoImport(db)) await afterReplace('Listo: volviste a como estaba antes de importar.');
    });

  const summary = pending ? backupSummary(pending) : null;

  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '700' }}>
        {last ? `Última copia: ${agoText(last, today)}` : 'Todavía no has hecho una copia'}
      </Txt>
      <Txt variant="small" muted>
        Por ahora tus datos solo viven en este {Platform.OS === 'web' ? 'navegador' : 'celular'}. La copia es un archivo
        con tus series, rutina, metas y ajustes; guárdala fuera (Drive, tu correo) para no perderlos. Más adelante se
        guardará sola en la nube.
      </Txt>
      <Button title="Exportar copia" disabled={busy} onPress={onExportPress} />
      {choosing ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md, gap: space.sm }}>
          <Button
            title={folder ? `Guardar en el celular (${folderLabel(folder)})` : 'Guardar en el celular'}
            disabled={busy}
            onPress={() => onExport('device')}
          />
          <Button
            kind="secondary"
            title="Compartir (Drive, WhatsApp, correo…)"
            disabled={busy}
            onPress={() => onExport('share')}
          />
          <Txt variant="small" style={{ color: c.textFaint }}>
            {folder
              ? 'Se guarda directo en esa carpeta. '
              : 'La primera vez el celular abre Documentos: toca "Usar esta carpeta" y "Permitir". La app crea ahí la carpeta Gym y desde entonces guarda las copias ahí directo. '}
            En el celular te salva si borras la app; si pierdes el celular, solo la de Drive o tu correo.
          </Txt>
          {folder ? (
            <Button
              kind="secondary"
              title="Guardar en otra carpeta"
              disabled={busy}
              onPress={() => onExport('device', true)}
            />
          ) : null}
        </View>
      ) : null}
      <Button kind="secondary" title="Importar una copia" disabled={busy} onPress={onPick} />

      {summary && pending ? (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md, gap: space.sm }}>
          <Txt style={{ fontWeight: '700' }}>Copia del {shortDate(localDate(new Date(pending.exportedAt)))}</Txt>
          <Txt variant="small" muted>
            {summary.sets} series en {summary.sessions} sesiones
            {summary.lastSession ? ` (la última el ${shortDate(summary.lastSession)})` : ''}
            {summary.goals ? ` · ${summary.goals} ${summary.goals === 1 ? 'meta' : 'metas'}` : ''}
            {summary.photos ? ` · ${summary.photos} ${summary.photos === 1 ? 'foto' : 'fotos'}` : ''}.
          </Txt>
          <Txt variant="small" style={{ color: c.warning }}>
            Reemplazará todo lo que hay en este {Platform.OS === 'web' ? 'navegador' : 'celular'}. Antes guardo lo
            actual para que puedas deshacerlo.
          </Txt>
          <Button title="Reemplazar mis datos" disabled={busy} onPress={onImport} />
          <Button kind="secondary" title="Cancelar" disabled={busy} onPress={() => setPending(null)} />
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
          title={
            confirmUndo
              ? '¿Seguro? Toca otra vez para deshacer'
              : `Deshacer la importación (${shortDate(localDate(new Date(snapshot)))})`
          }
          onPress={onUndo}
        />
      ) : null}
    </Card>
  );
}
