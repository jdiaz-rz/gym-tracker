// Lo que dice en los avisos la copia automática: la pregunta de una sola vez, y el aviso si no se pudo guardar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { getAutoBackup, hideAutoFailed, setAutoBackup } from '@/db/auto-backup';
import { useT } from '@/i18n';
import { runAutoBackup } from '@/ui/auto-backup';
import { PICKS_FOLDER } from '@/ui/auto-place';
import { Notice, NoticeText, Pair } from '@/ui/notices';
import { Button } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

const toFolder = () => router.push('/copia/carpeta');

/** `onAnswer`: ya se respondió, con `keep` en false si no hay nada más que decir aquí. */
export function AskAutoBackup({ onAnswer }: { onAnswer: (keep: boolean) => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.autoBackup;
  const [answer, setAnswer] = useState<'si' | 'no' | null>(null);
  const [busy, setBusy] = useBusy();

  const choose = async (on: boolean) => {
    if (busy) return;
    setBusy(true);
    await setAutoBackup(db, on, new Date().toISOString());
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
        detail={answer === 'si' ? `${k.doneWhere} ${k.doneLater}` : k.declined}
      />
    );
  return (
    <Notice id="copia_sola" icon="export" title={k.ask} detail={k.askDetail}>
      <NoticeText>{`${k.askWhat} ${k.privacy}`}</NoticeText>
      <Pair>
        {/* En iPhone se elige la carpeta en su pantalla, y ahí queda prendida. */}
        <Button title={k.yes} onPress={PICKS_FOLDER ? toFolder : () => choose(true)} />
        <Button kind="secondary" title={k.no} onPress={() => choose(false)} />
      </Pair>
    </Notice>
  );
}

export function AutoBackupFailed({ onEnd }: { onEnd: () => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.autoBackup;
  return (
    <Notice id="copia_fallida" icon="urgent" warn title={k.failed} detail={k.failedDetail}>
      <NoticeText>{k.failedWhy}</NoticeText>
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
      {PICKS_FOLDER ? <Button kind="secondary" title={k.otherFolder} onPress={toFolder} /> : null}
    </Notice>
  );
}
