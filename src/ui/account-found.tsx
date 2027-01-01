// La cuenta tenía una copia que no es de este celular: traerla, con el código o solo la parte abierta, o dejar lo de aquí.
// Son pantallas completas, una por paso.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { currentSummary, firstRecord } from '@/db/backup';
import { type Backup, type BackupSummary, type ParseResult, backupSummary } from '@/domain/backup';
import { CODE_LENGTH, readCode } from '@/domain/cloud-copy';
import { localDate, shortDate } from '@/domain/logging';
import { clockText } from '@/domain/outing-reminder';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { type AccountProblem, ProblemText, problemOf } from '@/ui/account-parts';
import { type FoundCopy, checkFound, openFound, takeCopy } from '@/ui/cloud-enter';
import { Alert, CLOSED_PARTS, Counts, IconShield, OPEN_PARTS, Parts, countsOf } from '@/ui/cloud-pieces';
import { PickCopy } from '@/ui/cloud-pick';
import { startUploading } from '@/ui/cloud-sync';
import { Page } from '@/ui/page';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { TypeCode } from '@/ui/type-code';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

type Step = 'ver' | 'codigo' | 'sin-codigo';

export function AccountFound({
  found,
  first,
  onArrived,
  onBrought,
  onKept,
  onCancel,
  onBack,
}: {
  found: FoundCopy;
  /** En la bienvenida: no hay nada en el celular que comparar ni que dejar. */
  first?: boolean;
  /** La copia ya se importó: la app vuelve a leer sus datos. */
  onArrived: () => Promise<void>;
  onBrought: (copy: BackupSummary) => void;
  /** Se deja lo de este celular, que empieza a subir. */
  onKept: () => void;
  /** Sale de la cuenta. */
  onCancel: () => void;
  /** Lo deja para después. */
  onBack: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.account.found;
  const [step, setStep] = useState<Step>('ver');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<AccountProblem | null>(null);
  /** Algo del código o de la copia, con sus propias palabras. */
  const [wrong, setWrong] = useState<string | null>(null);
  /** Lo que ya hay en este celular. */
  const [here, setHere] = useState<{ now: BackupSummary; since: string | null } | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([currentSummary(db), firstRecord(db)])
      .then(([now, since]) => alive && setHere({ now, since }))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);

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
  const take = async (read: ParseResult | null, code: string | null) => {
    if (!read) return setWrong(k.wrongCode);
    if (!read.ok) return setWrong(read.error);
    const copy: Backup = read.backup;
    await takeCopy(db, copy, code, onArrived);
    onBrought(backupSummary(copy));
  };
  const say =
    problem || wrong ? (
      <View style={{ marginTop: 18 }}>
        <ProblemText problem={problem} />
        {wrong ? <Alert>{wrong}</Alert> : null}
      </View>
    ) : null;
  const back = { label: first ? undefined : t.account.title, onPress: onBack };
  const toStart = { label: t.common.back, onPress: () => go('ver') };

  if (typeof found === 'string') {
    const newer = found === 'nueva';
    return (
      <Page
        back={back}
        badge={<IconShield gray icon="urgent" height={96} />}
        title={newer ? k.newer : k.broken}
        text={newer ? k.newerHint : k.brokenHint}
        foot={
          newer || first ? (
            <Button kind="secondary" title={k.cancel} onPress={onCancel} />
          ) : (
            <>
              <Button title={k.useThis} disabled={busy} onPress={keep} />
              <TextButton title={k.cancel} onPress={onCancel} />
            </>
          )
        }>
        {say}
      </Page>
    );
  }
  const { file, opened } = found;

  if (step === 'codigo') {
    const open = () =>
      run(async () => {
        const code = readCode(typed);
        if (code) await take(await openFound(db, file, code, t), code);
      });
    return (
      <Page
        typing
        back={toStart}
        title={k.askCode}
        text={k.askCodeHint}
        foot={
          <>
            <Button title={busy ? k.opening : k.open} disabled={busy || typed.length < CODE_LENGTH} onPress={open} />
            <TextButton title={k.noCode} onPress={() => go('sin-codigo')} />
          </>
        }>
        <TypeCode
          value={typed}
          wrong={wrong === k.wrongCode}
          onChange={(value) => {
            setTyped(value);
            setWrong(null);
          }}
          onWrong={setWrong}
          onSubmit={open}
        />
        {say}
      </Page>
    );
  }
  if (step === 'sin-codigo')
    return (
      <Page
        back={{ label: t.common.back, onPress: () => go('codigo') }}
        title={k.without}
        foot={
          <>
            <Button title={k.haveCode} disabled={busy} onPress={() => go('codigo')} />
            <Button
              kind="secondary"
              title={busy ? k.opening : k.withoutYes}
              disabled={busy}
              onPress={() => run(async () => take(await openFound(db, file, null, t), null))}
            />
          </>
        }>
        <Card style={{ marginTop: 18, paddingHorizontal: space.lg }}>
          <Parts first title={k.withoutBack} parts={OPEN_PARTS} />
        </Card>
        <Card style={{ marginTop: space.sm, paddingHorizontal: space.lg, opacity: 0.72 }}>
          <Parts first title={k.withoutLost.title} text={k.withoutLost.text} parts={CLOSED_PARTS} />
        </Card>
        <View style={{ marginTop: 20 }}>
          <Alert lead={k.withoutTip.lead}>{k.withoutTip.text}</Alert>
        </View>
        {say}
      </Page>
    );

  const copy = backupSummary(opened ?? { ...file.open, format: 'gym-copia', version: 1, exportedAt: file.exportedAt });
  const at = new Date(file.exportedAt);
  const from = k.from(shortDate(localDate(at), t), clockText({ hour: at.getHours(), minute: at.getMinutes() }, t));
  const bring = () => (opened ? run(async () => take(await checkFound(db, opened, t), null)) : go('codigo'));
  if (!here) return <Page back={back} />;
  const { now, since } = here;
  if (!first && now.sets + now.sessions + now.outings + now.goals + now.measures > 0)
    return (
      <PickCopy
        back={back}
        from={from}
        copy={copy}
        now={now}
        since={since}
        busy={busy}
        onBring={bring}
        onKeep={keep}
        onCancel={onCancel}>
        {say}
      </PickCopy>
    );
  return (
    <Page
      back={back}
      badge={<IconShield icon="cloud" height={96} />}
      title={k.title}
      text={from}
      foot={
        <>
          <Button icon="import" title={k.bringMine} disabled={busy} onPress={bring} />
          <TextButton title={k.other} onPress={onCancel} />
        </>
      }>
      <View style={{ marginTop: space.xl, flexDirection: 'row', gap: space.sm, marginHorizontal: -space.md }}>
        {countsOf(copy, t).map(([n, name]) => (
          <Card key={name} inset style={{ flex: 1, paddingVertical: 18, paddingHorizontal: space.lg }}>
            <Txt variant="number" style={{ fontSize: 38, lineHeight: 42 }}>
              {n.toLocaleString(t.common.locale)}
            </Txt>
            <Txt muted>{name}</Txt>
          </Card>
        ))}
      </View>
      <Txt variant="small" muted style={{ marginTop: space.lg }}>
        {k.only}
      </Txt>
      {say}
    </Page>
  );
}

/** La copia ya está en el celular. */
export function CopyIsBack({ copy, go, onGo }: { copy: BackupSummary; go: string; onGo: () => void }) {
  const t = useT();
  const k = t.account.found;
  const [busy, setBusy] = useBusy();
  return (
    <Page
      middle
      back={undefined}
      badge={<IconShield icon="check" height={124} />}
      title={k.done}
      foot={
        <Button
          title={go}
          disabled={busy}
          onPress={() => {
            setBusy(true);
            onGo();
          }}
        />
      }>
      <View style={{ marginTop: 20, flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
        <Counts of={countsOf(copy, t)} size={28} />
      </View>
      <Txt muted style={{ marginTop: 20, textAlign: 'center' }}>
        {k.doneHint}
      </Txt>
    </Page>
  );
}
