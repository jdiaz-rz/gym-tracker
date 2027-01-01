// La cuenta tenía una copia que no es de este celular: traerla con el código, traer solo la parte abierta o dejar lo de aquí.
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { currentSummary } from '@/db/backup';
import { type Backup, type BackupSummary, type ParseResult, backupSummary } from '@/domain/backup';
import { readCode } from '@/domain/cloud-copy';
import { localDate, shortDate } from '@/domain/logging';
import { clockText } from '@/domain/outing-reminder';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { type AccountProblem, ProblemText, problemOf } from '@/ui/account-parts';
import { ImportPreview } from '@/ui/backup-import';
import { type FoundCopy, checkFound, openFound, takeCopy } from '@/ui/cloud-enter';
import { startUploading } from '@/ui/cloud-sync';
import { Confirm } from '@/ui/confirm';
import { Field } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { TextButton, Warning, Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

type Step = 'ver' | 'codigo' | 'sin-codigo' | 'dejar';
type Ready = { backup: Backup; code: string | null; now: BackupSummary };

export function AccountFound({
  found,
  first,
  onArrived,
  onBrought,
  onKept,
  onCancel,
}: {
  found: FoundCopy;
  /** En la bienvenida: no hay nada en el celular que comparar ni que dejar. */
  first?: boolean;
  /** La copia ya se importó: la app vuelve a leer sus datos. */
  onArrived: () => Promise<void>;
  onBrought: () => void;
  /** Se deja lo de este celular, que empieza a subir. */
  onKept: () => void;
  onCancel: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.account.found;
  const [step, setStep] = useState<Step>('ver');
  const [typed, setTyped] = useState('');
  const [ready, setReady] = useState<Ready | null>(null);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<AccountProblem | null>(null);
  /** Algo del código o de la copia, con sus propias palabras. */
  const [wrong, setWrong] = useState<string | null>(null);

  const run = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    setWrong(null);
    try {
      await task();
    } catch (e) {
      setProblem(problemOf(e));
    } finally {
      setBusy(false);
    }
  };
  const go = (next: Step) => {
    setProblem(null);
    setWrong(null);
    setStep(next);
  };

  const keep = () =>
    run(async () => {
      await startUploading(db);
      onKept();
    });
  const take = (backup: Backup, code: string | null) =>
    run(async () => {
      await takeCopy(db, backup, code, onArrived);
      onBrought();
    });
  /** Ya abierta: en un celular con datos primero se comparan. */
  const compare = async (read: ParseResult | null, code: string | null) => {
    if (!read) return setWrong(k.wrongCode);
    if (!read.ok) return setWrong(read.error);
    const now = await currentSummary(db);
    if (!first && now.sets + now.sessions + now.outings + now.goals + now.measures > 0)
      return setReady({ backup: read.backup, code, now });
    await takeCopy(db, read.backup, code, onArrived);
    onBrought();
  };

  const say = (
    <>
      <ProblemText problem={problem} />
      {wrong ? (
        <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: c.warning }}>
          {wrong}
        </Txt>
      ) : null}
    </>
  );
  const leave = <TextButton title={k.cancel} onPress={onCancel} />;

  if (typeof found === 'string') {
    const newer = found === 'nueva';
    return (
      <Panel title={newer ? k.newer : k.broken} text={newer ? k.newerHint : k.brokenHint} warn>
        {say}
        {newer || first ? null : <Button title={k.useThis} disabled={busy} onPress={keep} />}
        {leave}
      </Panel>
    );
  }
  const { file, opened } = found;
  const copy = backupSummary(opened ?? { ...file.open, format: 'gym-copia', version: 1, exportedAt: file.exportedAt });

  if (ready)
    return (
      <Wide style={{ gap: space.md }}>
        <ImportPreview
          loose
          date={localDate(new Date(file.exportedAt))}
          now={ready.now}
          copy={backupSummary(ready.backup)}
          bodyPhotos={0}
          busy={busy}
          onReplace={() => take(ready.backup, ready.code)}
          onCancel={() => setReady(null)}
        />
        {say}
      </Wide>
    );
  if (step === 'codigo') {
    const open = () =>
      run(async () => {
        const code = readCode(typed);
        if (!code) return setWrong(k.badCode);
        await compare(await openFound(db, file, code, t), code);
      });
    return (
      <Panel title={k.askCode} text={k.askCodeHint}>
        <Field
          dark
          label={k.codeLabel}
          accessibilityLabel={k.codeLabel}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
          onSubmitEditing={open}
        />
        {say}
        <Button title={busy ? k.opening : k.open} disabled={busy || !typed.trim()} onPress={open} />
        <View style={{ marginVertical: -space.sm }}>
          <TextButton title={k.noCode} onPress={() => go('sin-codigo')} />
          <TextButton title={t.common.back} onPress={() => go('ver')} />
        </View>
      </Panel>
    );
  }
  if (step === 'sin-codigo')
    return (
      <Panel title={k.without}>
        <View style={{ gap: space.sm }}>
          <Line icon="check" label={k.withoutBack} what={k.withoutBackWhat} />
          <Line icon="close" label={k.withoutLost} what={k.withoutLostWhat} />
        </View>
        <Warning>{k.withoutTip}</Warning>
        {say}
        <Button title={k.haveCode} disabled={busy} onPress={() => go('codigo')} />
        <Button
          kind="secondary"
          title={busy ? k.opening : k.withoutYes}
          disabled={busy}
          onPress={() => run(async () => compare(await openFound(db, file, null, t), null))}
        />
      </Panel>
    );
  const at = new Date(file.exportedAt);
  return (
    <>
      <Panel
        title={k.title}
        text={k.from(shortDate(localDate(at), t), clockText({ hour: at.getHours(), minute: at.getMinutes() }, t))}>
        <Txt variant="heading">{k.has(copy.sessions, copy.outings)}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {k.only}
        </Txt>
        {say}
        <Button
          icon="import"
          title={k.bring}
          disabled={busy}
          onPress={() => (opened ? run(async () => compare(await checkFound(db, opened, t), null)) : go('codigo'))}
        />
        {first ? null : <Button kind="secondary" title={k.keep} disabled={busy} onPress={() => go('dejar')} />}
        <View style={{ marginVertical: -space.sm }}>{leave}</View>
      </Panel>
      {step === 'dejar' ? (
        <Confirm
          sheet
          text={k.keepAsk}
          loses={k.keepLoses}
          keeps={k.keepKeeps}
          yes={k.keepYes}
          busy={busy}
          onYes={() => {
            setStep('ver');
            keep();
          }}
          onNo={() => setStep('ver')}
        />
      ) : null}
    </>
  );
}

function Panel({ title, text, warn, children }: { title: string; text?: string; warn?: boolean; children: ReactNode }) {
  const c = useTheme();
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Icon name={warn ? 'urgent' : 'cloud'} size={32} color={warn ? c.warning : undefined} mono={warn} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt accessibilityRole="header" variant="subheading">
            {title}
          </Txt>
          {text ? (
            <Txt variant="small" style={{ color: c.textSoft }}>
              {text}
            </Txt>
          ) : null}
        </View>
      </View>
      <ZoneContext value="panel">{children}</ZoneContext>
    </Card>
  );
}

function Line({ icon, label, what }: { icon: 'check' | 'close'; label: string; what: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icon name={icon} size={22} />
      <Txt variant="small" muted style={{ flex: 1 }}>
        {label}: <Txt variant="small">{what}</Txt>
      </Txt>
    </View>
  );
}
