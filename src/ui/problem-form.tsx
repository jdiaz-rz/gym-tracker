// «Contar un problema»: la persona dice qué pasó, ve el mensaje completo y lo manda por correo a Fortka o a quien quiera. La app no manda nada sola.
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { POLICY } from '@/domain/privacy';
import { PROBLEMS, type ProblemKind, mailLink, problemMessage, wholeMessage } from '@/domain/problem';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { lastError } from '@/ui/fail-watch';
import { Field } from '@/ui/fields';
import { PillChoice } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { shareText } from '@/ui/share-text';
import { thisPhone } from '@/ui/this-phone';

/** Lo escrito se conserva mientras la app esté abierta: se puede ir a mirar otra pantalla y volver. */
type Draft = { kind: ProblemKind | null; text: string };
let draft: Draft = { kind: null, text: '' };
const keep = (next: Draft) => (draft = next);

export function ProblemForm() {
  const c = useTheme();
  const t = useT();
  const k = t.problem;
  const [{ kind, text }, setDraft] = useState(draft);
  const [error] = useState(lastError);
  const [phone] = useState(thisPhone);
  const [notice, setNotice] = useState<string | null>(null);
  const message = problemMessage(kind, text, phone, error, t);
  const { email } = POLICY;
  const empty = !text.trim() && !kind && !error;
  const write = async (to: string) => {
    try {
      await Linking.openURL(mailLink(to, message));
      setNotice(null);
    } catch {
      setNotice(k.noMail(to));
    }
  };
  const web = process.env.EXPO_OS === 'web';
  const ask = k.ask[kind ?? 'otra'];
  const change = (next: Partial<Draft>) => {
    setDraft(keep({ kind, text, ...next }));
    setNotice(null);
  };
  return (
    <View style={{ flexGrow: 1, marginTop: 18, marginHorizontal: -space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {PROBLEMS.map((p) => (
          <PillChoice
            key={p}
            title={k.kinds[p]}
            on={p === kind}
            onPress={() => change({ kind: p === kind ? null : p })}
          />
        ))}
      </View>
      <View style={{ marginTop: space.lg, marginHorizontal: space.md }}>
        <Field
          wide
          multiline
          accessibilityLabel={ask}
          placeholder={ask}
          value={text}
          maxLength={2000}
          onChangeText={(next) => change({ text: next })}
        />
      </View>
      <Txt accessibilityRole="header" variant="subheading" style={{ marginTop: space.xl, marginHorizontal: space.md }}>
        {k.preview}
      </Txt>
      <ZoneContext value="red">
        <View
          style={{
            marginTop: 10,
            marginLeft: 32,
            paddingVertical: 14,
            paddingHorizontal: space.lg,
            borderRadius: 20,
            borderBottomRightRadius: 5,
            backgroundColor: c.accent,
          }}>
          <Txt selectable style={{ color: c.onAccent, fontWeight: '600' }}>
            {message.title}
          </Txt>
          <Txt selectable style={{ marginTop: 6, color: c.onAccent }}>
            {message.text || '…'}
          </Txt>
          <Txt selectable style={{ marginTop: 10, color: c.onAccentMuted }}>
            {message.facts}
          </Txt>
        </View>
      </ZoneContext>
      <Txt variant="small" muted style={{ marginTop: space.md, marginHorizontal: space.md }}>
        {email ? `${k.privacy} ${k.mailPrivacy}` : k.privacy}
      </Txt>
      {notice ? (
        <Txt accessibilityLiveRegion="polite" style={{ marginTop: space.md, marginHorizontal: space.md }}>
          {notice}
        </Txt>
      ) : null}
      <View style={{ marginTop: 'auto', paddingTop: space.xl, gap: space.sm }}>
        {email ? <Button title={k.mail} icon="message" disabled={empty} onPress={() => write(email)} /> : null}
        <Button
          kind={email ? 'secondary' : 'primary'}
          title={k.send}
          icon="share"
          disabled={empty}
          onPress={async () =>
            setNotice((await shareText(wholeMessage(message))) ? (web ? k.copied : null) : k.notSent)
          }
        />
      </View>
    </View>
  );
}
