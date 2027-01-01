// El final de «Cuenta»: salir, o borrarla con lo que hay en la nube. Lo de este celular se queda en los dos casos.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { type AccountProblem, problemOf } from '@/ui/account-parts';
import { forgetGoogle } from '@/ui/cloud-enter';
import { Alert } from '@/ui/cloud-pieces';
import { deleteCloud } from '@/ui/cloud-sync';
import { Confirm } from '@/ui/confirm';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { askUnlock, canLock } from '@/ui/use-photo-lock';

type Props = {
  onLeave: () => Promise<void>;
  onDeleted: () => void;
  /** La sesión se cerró: el servidor no deja borrar sin entrar otra vez. */
  closed: boolean;
};

export function LeaveAccount({ onLeave, onDeleted, closed }: Props) {
  const db = useSQLiteContext();
  const k = useT().account;
  const [asking, setAsking] = useState<'salir' | 'borrar' | null>(null);
  /** Hay huella, cara o PIN que pedir. */
  const [lockable, setLockable] = useState(false);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<AccountProblem | null>(null);

  const askDelete = async () => {
    setProblem(null);
    setLockable(await canLock().catch(() => false));
    setAsking('borrar');
  };
  const erase = async () => {
    if (lockable && !(await askUnlock(k.delete.unlock).catch(() => false))) return;
    setBusy(true);
    try {
      await deleteCloud(db);
      await forgetGoogle();
      onDeleted();
    } catch (e) {
      setProblem(problemOf(e));
      setAsking(null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <RowsCard style={{ marginTop: space.sm, paddingVertical: 0 }}>
        <SettingRow plain icon="back" title={k.leave} detail={k.leaveHint} onPress={() => setAsking('salir')} />
        <SettingRow
          plain
          icon="trash"
          title={k.delete.title}
          detail={closed ? k.delete.closed : k.delete.hint}
          onPress={closed ? undefined : askDelete}
        />
      </RowsCard>
      {problem ? (
        <View style={{ marginTop: space.md }}>
          <Alert>{`${k.delete.failed} ${problem in k.problems ? k.problems[problem] : k.problems.otro}`}</Alert>
        </View>
      ) : null}
      {asking === 'salir' ? (
        <Confirm
          sheet
          text={k.leaveAsk}
          keeps={k.leaveKeeps}
          note={k.leaveNote}
          yes={k.leaveYes}
          onYes={async () => {
            setAsking(null);
            await onLeave();
          }}
          onNo={() => setAsking(null)}
        />
      ) : null}
      {asking === 'borrar' ? (
        <Confirm
          sheet
          text={k.delete.ask}
          loses={k.delete.loses}
          keeps={k.delete.keeps}
          note={lockable ? k.delete.noteLock : k.delete.note}
          yes={busy ? k.delete.doing : k.delete.yes}
          busy={busy}
          onYes={erase}
          // Ya empezada no se puede parar.
          onNo={() => busy || setAsking(null)}
        />
      ) : null}
    </>
  );
}
