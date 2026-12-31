// La contraseña de la copia en pantalla: el renglón que la pone o la quita, y la pregunta al importar una copia cerrada.
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { localDate, shortDate } from '@/domain/logging';
import { type BackupLock, type LockedBackup, MIN_PASSWORD, passwordProblem } from '@/domain/locked-backup';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { runAutoBackup } from '@/ui/auto-backup';
import { openLocked, setPassword, stopLocking } from '@/ui/backup-lock';
import { Field } from '@/ui/fields';
import { TextButton, Warning } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ padding: 14, gap: space.md, borderRadius: 18, backgroundColor: c.panel }}>
      <View style={{ gap: space.xs }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {text}
        </Txt>
      </View>
      <ZoneContext value="panel">{children}</ZoneContext>
    </View>
  );
}

function Problem({ children }: { children: string }) {
  const c = useTheme();
  return (
    <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: c.warning }}>
      {children}
    </Txt>
  );
}

function PasswordField({
  label,
  value,
  fresh,
  shown,
  onChange,
  onDone,
}: {
  label: string;
  value: string;
  /** Es una nueva, y no la que ya existe: así la ofrece guardar el celular. */
  fresh?: boolean;
  shown: boolean;
  onChange: (text: string) => void;
  onDone?: () => void;
}) {
  return (
    <Field
      dark
      label={label}
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      secureTextEntry={!shown}
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      autoComplete={fresh ? 'new-password' : 'current-password'}
      textContentType={fresh ? 'newPassword' : 'password'}
      onSubmitEditing={onDone}
    />
  );
}

/** Elegir la contraseña, dos veces y con su pista. */
export function NewPassword({ auto, onDone, onCancel }: { auto: boolean; onDone: () => void; onCancel: () => void }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.backupLock;
  const [password, setOne] = useState('');
  const [again, setAgain] = useState('');
  const [hint, setHint] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<string | null>(null);

  const save = async () => {
    const wrong = passwordProblem(password, again, hint);
    if (wrong) return setProblem(wrong === 'corta' ? k.problems.corta(MIN_PASSWORD) : k.problems[wrong]);
    setProblem(null);
    setBusy(true);
    try {
      await setPassword(db, password, hint);
      onDone();
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
      setBusy(false);
    }
  };
  return (
    <Panel title={k.new} text={k.what(auto)}>
      <Warning>{k.warning}</Warning>
      <PasswordField fresh label={k.password} value={password} shown={shown} onChange={setOne} />
      <PasswordField fresh label={k.again} value={again} shown={shown} onChange={setAgain} />
      <Txt variant="small" style={{ color: c.textSoft }}>
        {k.advice(MIN_PASSWORD)}
      </Txt>
      <Field dark label={k.hint} accessibilityLabel={k.hint} value={hint} maxLength={80} onChangeText={setHint} />
      <Txt variant="small" style={{ color: c.textSoft }}>
        {k.hintNote}
      </Txt>
      {problem ? <Problem>{problem}</Problem> : null}
      <Button title={busy ? k.saving : k.save} disabled={busy} onPress={save} />
      <View style={{ marginVertical: -space.sm }}>
        <TextButton title={shown ? k.hide : k.show} onPress={() => setShown(!shown)} />
        {busy ? null : <TextButton title={t.common.cancel} onPress={onCancel} />}
      </View>
    </Panel>
  );
}

/** Lo que se está haciendo con la contraseña. */
export type LockStep = 'poner' | 'quitar' | null;

/** El renglón de Ajustes. `onMessage`: lo que se dice debajo al terminar. */
export function BackupLockRow({
  lock,
  auto,
  step,
  setStep,
  onChange,
  onMessage,
}: {
  lock: BackupLock | null;
  /** Está prendida la copia automática. */
  auto: boolean;
  step: LockStep;
  setStep: (step: LockStep) => void;
  onChange: () => void;
  onMessage: (text: string) => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.backupLock;

  const finish = (text: string) => {
    setStep(null);
    onMessage(text);
    onChange();
    // Con la nueva, sin esperar a que se salga de la app.
    runAutoBackup(db);
  };
  if (step === 'poner')
    return (
      <NewPassword
        auto={auto}
        onDone={() => finish(lock ? k.changed : auto ? k.doneAuto : k.done)}
        onCancel={() => setStep(null)}
      />
    );
  if (step === 'quitar')
    return (
      <Panel title={k.stop} text={k.stopText}>
        <View style={{ gap: space.sm }}>
          <Button
            title={k.stopYes}
            onPress={async () => {
              await stopLocking(db);
              finish(k.stopped);
            }}
          />
          <Button kind="secondary" title={t.common.cancel} onPress={() => setStep(null)} />
        </View>
      </Panel>
    );
  return (
    <View>
      <SettingRow
        title={k.title}
        detail={lock ? k.on : k.off}
        on={lock !== null}
        onPress={() => setStep(lock ? 'quitar' : 'poner')}
      />
      {lock ? (
        <>
          {lock.hint ? (
            <Txt variant="small" style={{ color: c.textMuted }}>
              {k.hintIs(lock.hint)}
            </Txt>
          ) : null}
          <View style={{ alignItems: 'flex-start' }}>
            <TextButton small title={k.change} onPress={() => setStep('poner')} />
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Pide la contraseña de una copia cerrada; `onOpen` recibe la copia ya abierta. */
export function OpenLocked({
  file,
  onOpen,
  onCancel,
}: {
  file: LockedBackup;
  onOpen: (text: string) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useT();
  const k = t.backupLock;
  const [password, setPasswordText] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<string | null>(null);
  const open = async () => {
    if (busy || !password.trim()) return;
    setProblem(null);
    setBusy(true);
    try {
      const text = await openLocked(file, password);
      if (text !== null) return await onOpen(text);
      setProblem(k.wrong);
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title={k.openTitle(shortDate(localDate(new Date(file.exportedAt)), t))} text={k.openText}>
      {file.hint ? <Txt style={{ fontWeight: '600' }}>{k.hintIs(file.hint)}</Txt> : null}
      <PasswordField label={k.password} value={password} shown={shown} onChange={setPasswordText} onDone={open} />
      {problem ? <Problem>{problem}</Problem> : null}
      <Button title={busy ? k.opening : k.open} disabled={busy || !password.trim()} onPress={open} />
      <View style={{ marginVertical: -space.sm }}>
        <TextButton title={shown ? k.hide : k.show} onPress={() => setShown(!shown)} />
        {busy ? null : <TextButton title={t.common.cancel} onPress={onCancel} />}
      </View>
    </Panel>
  );
}
