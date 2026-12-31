// «Contar un problema»: la persona escribe qué pasó, ve el mensaje completo y elige a quién mandarlo. La app no manda nada sola.
import { useState } from 'react';
import { View } from 'react-native';

import { problemMessage } from '@/domain/problem';
import { useLang, useT } from '@/i18n';
import { space } from '@/theme';
import { lastError } from '@/ui/fail-watch';
import { Field } from '@/ui/fields';
import { Button, Card, Txt } from '@/ui/primitives';
import { shareText } from '@/ui/share-text';
import { thisPhone } from '@/ui/this-phone';

/** Lo escrito se conserva mientras la app esté abierta: se puede ir a mirar otra pantalla y volver. */
let draft = '';

export function ProblemForm() {
  const t = useT();
  const k = t.problem;
  const lang = useLang();
  const [text, setText] = useState(draft);
  const [error] = useState(lastError);
  const [phone] = useState(() => thisPhone(lang));
  const [notice, setNotice] = useState<string | null>(null);
  const message = problemMessage(text, phone, error, t);
  const web = process.env.EXPO_OS === 'web';
  return (
    <View style={{ gap: space.lg }}>
      <Txt muted>{k.intro}</Txt>
      <Field
        wide
        multiline
        label={k.field}
        accessibilityLabel={k.field}
        placeholder={k.placeholder}
        value={text}
        maxLength={2000}
        onChangeText={(next) => {
          draft = next;
          setText(next);
          setNotice(null);
        }}
      />
      <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg }}>
        <Txt variant="subheading">{k.preview}</Txt>
        <Txt variant="small" selectable style={{ marginVertical: space.md }}>
          {message}
        </Txt>
        <Txt variant="small" muted>
          {k.privacy}
        </Txt>
      </Card>
      {notice ? <Txt accessibilityLiveRegion="polite">{notice}</Txt> : null}
      <Button
        title={k.send}
        icon="share"
        disabled={!text.trim() && !error}
        onPress={async () => setNotice((await shareText(message)) ? (web ? k.copied : null) : k.notSent)}
      />
    </View>
  );
}
