// Ponerle contraseña a las copias, o cambiarla.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getAutoBackup } from '@/db/auto-backup';
import { getLock } from '@/db/backup-lock';
import { useT } from '@/i18n';
import { runAutoBackup } from '@/ui/auto-backup';
import { NewPassword } from '@/ui/backup-password';
import { leaveNote } from '@/ui/copy-handoff';
import { useFail } from '@/ui/use-fail';

export default function PasswordScreen() {
  const db = useSQLiteContext();
  const k = useT().backupLock;
  const [now, setNow] = useState({ auto: false, locked: false });
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([getAutoBackup(db), getLock(db)])
      .then(([auto, lock]) => alive && setNow({ auto: auto.on === true, locked: lock !== null }))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);
  return (
    <NewPassword
      auto={now.auto}
      onDone={() => {
        leaveNote(now.locked ? k.changed : now.auto ? k.doneAuto : k.done);
        // Con la nueva, sin esperar a que se salga de la app.
        runAutoBackup(db);
        router.dismissTo('/copia');
      }}
    />
  );
}
