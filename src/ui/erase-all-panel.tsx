// «Borrar todos mis datos» paso a paso: ofrece una copia, pregunta otra vez y borra.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { CloudError } from '@/domain/cloud-server';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import { SAVES_TO_DOWNLOADS, exportBackup } from '@/ui/backup-files';
import { BottomSheet } from '@/ui/bottom-sheet';
import { type CloudFate, cloudFate } from '@/ui/cloud-sync';
import { Confirm } from '@/ui/confirm';
import { eraseEverything } from '@/ui/erase-all';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, CheckMark, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { SettingRow } from '@/ui/setting-rows';
import { Shield } from '@/ui/shield';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

/** Guarda una copia y deja dicho cómo le fue. */
export function useSaveCopy() {
  const db = useSQLiteContext();
  const t = useT();
  const [busy, setBusy] = useBusy();
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const save = async () => {
    setBusy(true);
    try {
      const done = await exportBackup(db, SAVES_TO_DOWNLOADS ? 'device' : 'share');
      if (!done) return;
      const where = done.folder ? t.backup.savedIn(done.folder, done.name) : t.privacy.mine.copied;
      setMessage({ text: done.locked ? `${where} ${t.backupLock.goesLocked}` : where });
    } catch (e) {
      setMessage({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), bad: true });
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, save };
}

export function EraseAll({ row }: { /** Como un renglón dentro de un panel, no como un botón. */ row?: boolean }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.privacy.mine;
  const rest = useRestTimer();
  const copy = useSaveCopy();
  const [step, setStep] = useState<'copia' | 'seguro' | 'borrando' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** Qué pasa con la nube. null: todavía se está mirando. */
  const [fate, setFate] = useState<CloudFate | null>(null);
  const fail = useFail();
  const close = () => setStep(null);
  const start = () => {
    setStep('copia');
    setProblem(null);
    setFate(null);
    cloudFate(db).then(setFate).catch(fail);
  };

  const erase = async () => {
    setStep('borrando');
    try {
      await eraseEverything(db, rest.stop, fate === 'borrar');
    } catch (e) {
      setProblem(
        e instanceof CloudError
          ? `${k.nothingErased} ${t.account.problems[e.why]}`
          : t.common.couldNot(e instanceof Error ? e.message : String(e)),
      );
      setStep(null);
    }
  };

  const more =
    fate === null
      ? k.sure.looking
      : fate === 'borrar'
        ? k.sure.moving
        : fate === 'nada'
          ? null
          : k.sure.cloudStays[fate];
  const note = more ? `${k.sure.note}\n\n${more}` : k.sure.note;
  const saved = copy.message && !copy.message.bad;
  return (
    <View style={{ gap: space.sm }}>
      {row ? (
        <SettingRow icon="trash" title={k.erase} detail={t.privacy.refused.eraseHint} onPress={start} />
      ) : (
        <Button kind="secondary" icon="trash" title={k.erase} onPress={start} />
      )}
      {problem ? (
        <Txt
          variant="small"
          accessibilityLiveRegion="polite"
          style={{ marginHorizontal: row ? 0 : space.md, marginBottom: row ? space.md : 0, color: c.warning }}>
          {problem}
        </Txt>
      ) : null}

      {step === 'copia' ? (
        <BottomSheet title={k.first.title} plain onClose={close}>
          <Txt style={{ marginBottom: 18, lineHeight: 22, color: c.textSoft }}>{k.first.text}</Txt>
          {copy.message ? (
            <View style={{ marginBottom: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              {saved ? <CheckMark on size={28} /> : null}
              <Txt
                accessibilityLiveRegion="polite"
                style={{ flex: 1, fontWeight: '600', color: saved ? c.text : c.warning }}>
                {copy.message.text}
              </Txt>
            </View>
          ) : null}
          <View style={{ gap: space.sm }}>
            {saved ? null : <Button icon="export" title={k.first.copy} disabled={copy.busy} onPress={copy.save} />}
            <Button
              kind="secondary"
              title={saved ? k.first.next : k.first.go}
              disabled={copy.busy}
              onPress={() => setStep('seguro')}
            />
          </View>
          <TextButton title={t.common.cancel} onPress={close} />
        </BottomSheet>
      ) : null}
      {step === 'seguro' ? (
        <Confirm
          sheet
          text={k.sure.title}
          loses={k.sure.loses(fate === 'borrar')}
          keeps={k.sure.keeps}
          note={note}
          yes={k.sure.yes}
          busy={fate === null}
          onYes={erase}
          onNo={close}
        />
      ) : null}
      {step === 'borrando' ? (
        <AppModal visible statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
          <View
            accessible
            accessibilityLiveRegion="polite"
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              backgroundColor: c.background,
            }}>
            <Shield height={96} gray>
              <Icon name="trash" size={48} color="#9A9DA2" mono />
            </Shield>
            <Txt variant="heading">{k.erasing}</Txt>
          </View>
        </AppModal>
      ) : null}
    </View>
  );
}
