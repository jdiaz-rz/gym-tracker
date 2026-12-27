// Lo que dice en Hoy la copia automática: la pregunta de una sola vez, y el aviso si no se pudo guardar.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { getAutoBackup, hideAutoFailed, setAutoBackup } from '@/db/auto-backup';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { runAutoBackup } from '@/ui/auto-backup';
import { Icon } from '@/ui/icon';
import { Card, CheckMark, SmallButton, Txt } from '@/ui/primitives';

/** `onAnswer`: ya se respondió, con `keep` en false si no hay nada más que decir aquí. `onEnd`: ya se leyó. */
export function AskAutoBackup({ onAnswer, onEnd }: { onAnswer: (keep: boolean) => void; onEnd: () => void }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.autoBackup;
  const [answer, setAnswer] = useState<'si' | 'no' | null>(null);
  const [busy, setBusy] = useState(false);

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

  if (answer === 'no')
    return (
      <Txt variant="small" muted style={{ marginTop: space.lg }}>
        {k.declined}
      </Txt>
    );
  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 14 }}>
        {answer ? <CheckMark on size={34} /> : <Icon name="export" size={34} />}
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {answer ? k.done : k.ask}
          </Txt>
          <Txt style={{ color: c.textSoft }}>{answer ? k.doneWhere : k.askWhat}</Txt>
          <Txt variant="small" muted>
            {answer ? k.doneLater : k.privacy}
          </Txt>
        </View>
      </View>
      <ZoneContext value="panel">
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {answer ? (
            <SmallButton grow title={t.backup.close} onPress={onEnd} />
          ) : (
            <>
              <SmallButton grow accent title={k.yes} onPress={() => choose(true)} />
              <SmallButton grow title={k.no} onPress={() => choose(false)} />
            </>
          )}
        </View>
      </ZoneContext>
    </Card>
  );
}

export function AutoBackupFailed({ onEnd }: { onEnd: () => void }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.autoBackup;
  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={34} color={c.warning} mono />
        <View style={{ flex: 1, gap: 6 }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {k.failed}
          </Txt>
          <Txt style={{ color: c.textSoft }}>{k.failedWhy}</Txt>
        </View>
      </View>
      <ZoneContext value="panel">
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SmallButton grow accent title={k.retry} onPress={() => runAutoBackup(db)} />
          <SmallButton
            grow
            title={t.backup.notNow}
            onPress={async () => {
              await hideAutoFailed(db);
              onEnd();
            }}
          />
        </View>
      </ZoneContext>
    </Card>
  );
}
