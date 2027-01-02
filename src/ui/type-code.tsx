// Escribir el código de recuperación: se ve en grupos de cuatro, y el campo de verdad está encima sin verse.
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { CODE_LENGTH, cleanCode, readCode } from '@/domain/cloud-copy';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { Button, Txt } from '@/ui/primitives';
import { CodeGroup } from '@/ui/recovery-card';

import { PrivateScreen } from '../../modules/private-screen';

const GROUP = 4;
const CELL = { width: '32%', height: 64, alignItems: 'center', justifyContent: 'center' } as const;

export function TypeCode({
  value,
  wrong,
  onChange,
  onWrong,
  onSubmit,
}: {
  value: string;
  /** El que está escrito no sirvió. */
  wrong: boolean;
  onChange: (value: string) => void;
  onWrong: (why: string) => void;
  onSubmit: () => void;
}) {
  const c = useTheme();
  const k = useT().account.found;
  const [focused, setFocused] = useState(false);
  // Mientras se escribe no sale en capturas ni en la lista de apps abiertas.
  useEffect(() => {
    PrivateScreen?.hide(true).catch(() => undefined);
    return () => void PrivateScreen?.hide(false).catch(() => undefined);
  }, []);
  const active = value.length < CODE_LENGTH ? Math.floor(value.length / GROUP) : -1;
  return (
    <View style={{ marginTop: 20, marginHorizontal: -space.md, gap: space.sm }}>
      <View>
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm }}>
          {Array.from({ length: CODE_LENGTH / GROUP }, (_, i) => {
            const text = value.slice(i * GROUP, (i + 1) * GROUP);
            return (
              <View
                key={i}
                style={[
                  CELL,
                  {
                    borderRadius: radius.md,
                    borderWidth: 2,
                    borderColor: wrong ? c.warning : focused && i === active ? c.text : 'transparent',
                    backgroundColor: c.field,
                  },
                ]}>
                <CodeGroup ink={text ? c.text : c.textFaint}>{text || '····'}</CodeGroup>
              </View>
            );
          })}
          <View style={CELL}>
            <Txt muted>{k.written(value.length, CODE_LENGTH)}</Txt>
          </View>
        </View>
        <Input
          accessibilityLabel={k.codeLabel}
          value={value}
          onChangeText={(text) => onChange(cleanCode(text))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmit}
          autoCapitalize="characters"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          importantForAutofill="no"
          returnKeyType="done"
          caretHidden
          // Casi invisible: con 0, en algunos celulares deja de recibir toques.
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.01, fontSize: 16 }}
        />
      </View>
      <Button
        kind="secondary"
        icon="paste"
        title={k.paste}
        onPress={async () => {
          const code = readCode(await Clipboard.getStringAsync());
          if (code) onChange(code);
          else onWrong(k.notACode);
        }}
      />
    </View>
  );
}
