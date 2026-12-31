// Lo que dice en los avisos la copia automática: la pregunta de una sola vez, y el aviso si no se pudo guardar.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { getAutoBackup, hideAutoFailed, setAutoBackup } from '@/db/auto-backup';
import { getLock } from '@/db/backup-lock';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { runAutoBackup } from '@/ui/auto-backup';
import { PICKS_FOLDER, chooseAutoFolder } from '@/ui/auto-place';
import { CAN_LOCK } from '@/ui/backup-lock';
import { NewPassword } from '@/ui/backup-lock-panels';
import { Notice, NoticeText, Pair } from '@/ui/notices';
import { Button, Txt } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

/** `onAnswer`: ya se respondió, con `keep` en false si no hay nada más que decir aquí. */
export function AskAutoBackup({ onAnswer }: { onAnswer: (keep: boolean) => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.autoBackup;
  const [answer, setAnswer] = useState<'si' | 'no' | null>(null);
  const [busy, setBusy] = useBusy();
  const [bad, setBad] = useState(false);
  /** En iPhone, después de elegir la carpeta: ponerle contraseña. */
  const [lock, setLock] = useState<'ofrecer' | 'poniendo' | null>(null);

  const choose = async (on: boolean) => {
    if (busy) return;
    setBusy(true);
    setBad(false);
    try {
      if (on && PICKS_FOLDER) {
        if (!(await chooseAutoFolder(db))) return setBusy(false);
        if (CAN_LOCK && !(await getLock(db))) setLock('ofrecer');
      }
      await setAutoBackup(db, on, new Date().toISOString());
    } catch {
      setBad(true);
      return setBusy(false);
    }
    if (on) await runAutoBackup(db);
    // Si la primera falló, en lugar de esta sale el aviso.
    const failed = (await getAutoBackup(db)).failed;
    if (!failed) setAnswer(on ? 'si' : 'no');
    onAnswer(!failed);
    setBusy(false);
  };

  if (answer)
    return (
      <Notice
        id="copia_sola"
        icon="export"
        done={answer === 'si'}
        title={answer === 'si' ? k.done : k.declinedTitle}
        detail={answer === 'si' ? `${k.doneWhere} ${k.doneLater}` : k.declined}>
        {lock === 'ofrecer' ? (
          <>
            <NoticeText>{k.lockTip}</NoticeText>
            <Button kind="secondary" title={k.lock} onPress={() => setLock('poniendo')} />
          </>
        ) : lock === 'poniendo' ? (
          <NewPassword
            auto
            onDone={() => {
              setLock(null);
              runAutoBackup(db);
            }}
            onCancel={() => setLock('ofrecer')}
          />
        ) : null}
      </Notice>
    );
  return (
    <Notice id="copia_sola" icon="export" title={k.ask} detail={k.askDetail}>
      <NoticeText>{`${k.askWhat} ${k.privacy}`}</NoticeText>
      {PICKS_FOLDER ? <NoticeText>{k.howTo}</NoticeText> : null}
      {bad ? <FolderProblem /> : null}
      <Pair>
        <Button title={k.yes} onPress={() => choose(true)} />
        <Button kind="secondary" title={k.no} onPress={() => choose(false)} />
      </Pair>
    </Notice>
  );
}

function FolderProblem() {
  const c = useTheme();
  const k = useT().autoBackup;
  return (
    <Txt accessibilityLiveRegion="polite" style={{ color: c.warning }}>
      {k.noFolder}
    </Txt>
  );
}

export function AutoBackupFailed({ onEnd }: { onEnd: () => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.autoBackup;
  const [bad, setBad] = useState(false);
  return (
    <Notice id="copia_fallida" icon="urgent" warn title={k.failed} detail={k.failedDetail}>
      <NoticeText>{PICKS_FOLDER ? `${k.failedWhy} ${k.howTo}` : k.failedWhy}</NoticeText>
      <Pair>
        <Button title={k.retry} onPress={() => runAutoBackup(db)} />
        <Button
          kind="secondary"
          title={t.backup.notNow}
          onPress={async () => {
            await hideAutoFailed(db);
            onEnd();
          }}
        />
      </Pair>
      {PICKS_FOLDER ? (
        <Button
          kind="secondary"
          title={k.otherFolder}
          onPress={async () => {
            setBad(false);
            try {
              if (!(await chooseAutoFolder(db))) return;
            } catch {
              return setBad(true);
            }
            await setAutoBackup(db, true, new Date().toISOString());
            await runAutoBackup(db);
          }}
        />
      ) : null}
      {bad ? <FolderProblem /> : null}
    </Notice>
  );
}
