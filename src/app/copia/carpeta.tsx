// En iPhone, elegir la carpeta de la copia automática; al elegirla queda prendida.
import { Redirect, router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { getAutoFolder } from '@/db/auto-folder';
import { getLock } from '@/db/backup-lock';
import { useT } from '@/i18n';
import { runAutoBackup } from '@/ui/auto-backup';
import { PICKS_FOLDER, chooseAutoFolder } from '@/ui/auto-place';
import { PickFolder } from '@/ui/backup-folder';
import { CAN_LOCK } from '@/ui/backup-lock';
import { leaveNote } from '@/ui/copy-handoff';

export default function FolderScreen() {
  const db = useSQLiteContext();
  const k = useT().autoBackup;
  if (!PICKS_FOLDER) return <Redirect href="/copia" />;
  const pick = async () => {
    const before = (await getAutoBackup(db)).on ? await getAutoFolder(db) : null;
    if (!(await chooseAutoFolder(db))) return;
    await setAutoBackup(db, true, new Date().toISOString());
    await runAutoBackup(db);
    // Si no se pudo guardar, la pantalla de la copia ya lo dice.
    if (!(await getAutoBackup(db)).failed) {
      const moved = before && before.path !== (await getAutoFolder(db))?.path;
      const tip = CAN_LOCK && !(await getLock(db)) ? k.lockTip : '';
      leaveNote([moved ? k.moved : before ? '' : `${k.done}.`, moved || !before ? tip : ''].filter(Boolean).join(' '));
    }
    router.dismissTo('/copia');
  };
  return <PickFolder onPick={pick} />;
}
