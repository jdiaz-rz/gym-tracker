// La contraseña de la copia: elegirla, y escribirla al importar una copia cerrada. Son pantallas completas.
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentProps, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type LockedBackup, MIN_PASSWORD, passwordProblem, passwordStrength } from '@/domain/locked-backup';
import { localDate, shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { openLocked, setPassword } from '@/ui/backup-lock';
import { Alert, IconShield } from '@/ui/cloud-pieces';
import { Input } from '@/ui/input';
import { Page } from '@/ui/page';
import { TextButton } from '@/ui/pieces';
import { Button, Txt, withTypeface } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

/** Un campo con su nombre encima. `onShow`: el botón para ver lo que se escribe. */
function Written({
  label,
  shown,
  onShow,
  ...rest
}: ComponentProps<typeof Input> & { label: string; shown?: boolean; onShow?: () => void }) {
  const c = useTheme();
  const k = useT().backupLock;
  return (
    <View>
      <Txt style={{ marginLeft: space.xs, marginBottom: 6, fontWeight: '600' }}>{label}</Txt>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: c.tone('#4A4A4A'),
          backgroundColor: c.field,
        }}>
        <Input
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          style={[
            withTypeface({ fontSize: 17 }),
            { flex: 1, minWidth: 0, height: 54, paddingHorizontal: 14, color: c.text },
          ]}
          {...rest}
        />
        {onShow ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? k.hideSpoken : k.showSpoken}
            onPress={onShow}
            style={({ pressed }) => ({
              minHeight: 44,
              paddingHorizontal: 14,
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}>
            <Txt variant="small" style={{ fontWeight: '600', color: c.textSoft }}>
              {shown ? k.hide : k.show}
            </Txt>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Elegir la contraseña, dos veces y con su pista. */
export function NewPassword({ auto, onDone }: { auto: boolean; onDone: () => void }) {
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

  const strength = passwordStrength(password);
  const wrong = passwordProblem(password, again, hint);
  const badHint = password.trim() !== '' && passwordProblem(password, password, hint) === 'pista';
  const different = wrong === 'distinta' && again.length >= password.length;
  const save = async () => {
    if (busy || wrong) return;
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
  const field = {
    secureTextEntry: !shown,
    autoComplete: 'new-password',
    textContentType: 'newPassword',
  } as const;
  return (
    <Page
      typing
      title={k.new}
      text={k.what(auto)}
      foot={
        <Button
          title={busy ? k.saving : different ? k.different : k.save}
          disabled={busy || wrong !== null}
          onPress={save}
        />
      }>
      <View style={{ marginTop: 20, marginHorizontal: -space.md, gap: space.lg }}>
        <View>
          <Written
            {...field}
            label={k.password}
            value={password}
            onChangeText={setOne}
            shown={shown}
            onShow={() => setShown(!shown)}
          />
          <View style={{ marginTop: 10, marginHorizontal: space.xs, flexDirection: 'row', gap: 5 }}>
            {[1, 2, 3].map((i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: strength < i ? c.border : strength === 1 ? c.warning : c.accentBright,
                }}
              />
            ))}
          </View>
          <Txt
            variant="small"
            muted
            accessibilityLiveRegion="polite"
            style={{ marginTop: 7, marginHorizontal: space.xs }}>
            {k.strength[Math.max(0, strength - 1)](MIN_PASSWORD)}
          </Txt>
        </View>
        <Written {...field} label={k.again} value={again} onChangeText={setAgain} />
        <View>
          <Written label={k.hint} value={hint} maxLength={80} onChangeText={setHint} />
          <Txt
            variant="small"
            style={{ marginTop: 7, marginHorizontal: space.xs, color: badHint ? c.warning : c.textMuted }}>
            {badHint ? k.badHint : k.hintNote}
          </Txt>
        </View>
      </View>
      <View style={{ marginTop: 20, gap: space.md }}>
        <Alert>{k.warning}</Alert>
        {problem ? <Alert>{problem}</Alert> : null}
      </View>
    </Page>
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
    <Page
      typing
      back={{ onPress: onCancel }}
      badge={<IconShield icon="lock" height={96} />}
      title={k.openTitle}
      text={k.openText(shortDate(localDate(new Date(file.exportedAt)), t))}
      foot={
        <>
          <Button title={busy ? k.opening : k.open} disabled={busy || !password.trim()} onPress={open} />
          <TextButton title={t.common.cancel} onPress={onCancel} />
        </>
      }>
      <View style={{ marginTop: space.xl, marginHorizontal: -space.md }}>
        <Written
          label={k.password}
          value={password}
          onChangeText={setPasswordText}
          secureTextEntry={!shown}
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={open}
          shown={shown}
          onShow={() => setShown(!shown)}
        />
        {file.hint ? (
          <Txt style={{ marginTop: 10, marginHorizontal: space.xs, fontWeight: '600' }}>{k.hintIs(file.hint)}</Txt>
        ) : null}
      </View>
      {problem ? (
        <View style={{ marginTop: 18 }}>
          <Alert>{problem}</Alert>
        </View>
      ) : null}
    </Page>
  );
}
