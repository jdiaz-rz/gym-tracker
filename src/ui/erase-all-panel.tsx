// «Borrar todos mis datos» paso a paso: ofrece una copia, pregunta otra vez y borra.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { SAVES_TO_DOWNLOADS, exportBackup } from '@/ui/backup-files';
import { Confirm } from '@/ui/confirm';
import { eraseEverything } from '@/ui/erase-all';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

/** Guarda una copia y deja dicho cómo le fue. */
export function useSaveCopy() {
  const db = useSQLiteContext();
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const save = async () => {
    setBusy(true);
    try {
      const done = await exportBackup(db, SAVES_TO_DOWNLOADS ? 'device' : 'share');
      if (done) setMessage({ text: done.folder ? t.backup.savedIn(done.folder, done.name) : t.privacy.mine.copied });
    } catch (e) {
      setMessage({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), bad: true });
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, save };
}

export function EraseAll() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.privacy.mine;
  const rest = useRestTimer();
  const copy = useSaveCopy();
  const [step, setStep] = useState<'copia' | 'seguro' | 'borrando' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const erase = async () => {
    setStep('borrando');
    setProblem(null);
    try {
      await eraseEverything(db, rest.stop);
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
      setStep(null);
    }
  };

  if (step === 'borrando')
    return (
      <Txt muted accessibilityLiveRegion="polite" style={{ padding: space.lg, textAlign: 'center' }}>
        {k.erasing}
      </Txt>
    );
  if (step === 'seguro')
    return (
      <Confirm
        loose
        text={k.sure.title}
        loses={k.sure.loses}
        keeps={k.sure.keeps}
        note={k.sure.note}
        yes={k.sure.yes}
        onYes={erase}
        onNo={() => setStep(null)}
      />
    );
  if (step === 'copia')
    return (
      <Card style={{ padding: space.lg, gap: space.sm }}>
        <Txt variant="subheading">{k.first.title}</Txt>
        <Txt variant="small" muted style={{ marginBottom: space.sm }}>
          {k.first.text}
        </Txt>
        {copy.message ? (
          <Txt
            variant="small"
            accessibilityLiveRegion="polite"
            style={{ color: copy.message.bad ? c.warning : c.text }}>
            {copy.message.text}
          </Txt>
        ) : null}
        <Button kind="light" icon="export" title={k.first.copy} disabled={copy.busy} onPress={copy.save} />
        <Button
          kind="secondary"
          title={copy.message && !copy.message.bad ? k.first.next : k.first.go}
          disabled={copy.busy}
          onPress={() => setStep('seguro')}
        />
        <TextButton title={t.common.cancel} onPress={() => setStep(null)} />
      </Card>
    );
  return (
    <View style={{ gap: space.sm }}>
      <Button kind="secondary" icon="trash" title={k.erase} onPress={() => setStep('copia')} />
      {problem ? (
        <Txt variant="small" accessibilityLiveRegion="polite" style={{ marginHorizontal: space.md, color: c.warning }}>
          {problem}
        </Txt>
      ) : null}
    </View>
  );
}
