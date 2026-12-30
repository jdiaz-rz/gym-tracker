// «Apariencia» en Ajustes: tres miniaturas de una pantalla para elegir el tema.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { setSetting } from '@/db/settings';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { rememberScheme } from '@/theme/remember';
import { SCHEMES, SCHEME_KEY, type SchemeChoice, getScheme, setScheme } from '@/theme/scheme';
import { Txt } from '@/ui/primitives';
import { type Fold, FoldRow } from '@/ui/setting-rows';

/** Cada miniatura muestra su tema, sin importar cuál esté puesto. */
const PAGES = {
  oscuro: { page: '#0A0A0A', title: '#F2F2F2', card: '#1C1C1C', line: '#6B6B6B' },
  claro: { page: '#F0F0F0', title: '#0F0F0F', card: '#FFFFFF', line: '#B0B0B0' },
};

function Page({ of }: { of: keyof typeof PAGES }) {
  const p = PAGES[of];
  return (
    <View style={{ flex: 1, padding: space.sm, gap: 6, backgroundColor: p.page }}>
      <View style={{ width: '60%', height: 6, borderRadius: 3, backgroundColor: p.title }} />
      <View style={{ height: 20, borderRadius: 5, backgroundColor: '#761414' }} />
      <View
        style={{ height: 26, borderRadius: 5, padding: 6, gap: 5, justifyContent: 'center', backgroundColor: p.card }}>
        <View style={{ width: '80%', height: 4, borderRadius: 2, backgroundColor: p.line }} />
        <View style={{ width: '55%', height: 4, borderRadius: 2, backgroundColor: p.line }} />
      </View>
    </View>
  );
}

export function ThemeSettings(fold: Fold) {
  const c = useTheme();
  const db = useSQLiteContext();
  const k = useT().settings.theme;
  const [choice, setChoice] = useState(getScheme);
  const choose = (next: SchemeChoice) => {
    setChoice(next);
    setScheme(next);
    rememberScheme(next);
    setSetting(db, SCHEME_KEY, next);
  };
  return (
    <FoldRow icon="light" title={k.title} value={k.names[choice]} {...fold}>
      <View accessibilityRole="radiogroup" accessibilityLabel={k.title} style={{ flexDirection: 'row', gap: 10 }}>
        {SCHEMES.map((s) => (
          <Pressable
            key={s}
            accessibilityRole="radio"
            accessibilityState={{ checked: s === choice }}
            accessibilityLabel={k.names[s]}
            onPress={() => choose(s)}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: space.sm, opacity: pressed ? 0.75 : 1 })}>
            <View
              style={{
                width: '100%',
                height: 98,
                padding: 3,
                borderRadius: 16,
                borderWidth: 2,
                borderColor: s === choice ? c.text : 'transparent',
              }}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  borderRadius: 11,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: '#8080804D',
                }}>
                {s === 'claro' ? null : <Page of="oscuro" />}
                {s === 'oscuro' ? null : <Page of="claro" />}
              </View>
            </View>
            <Txt
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              style={{ fontSize: 15, lineHeight: 20, fontWeight: '600' }}>
              {k.names[s]}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Txt variant="small" muted style={{ marginTop: space.md, marginHorizontal: space.xs }}>
        {k.hint}
      </Txt>
    </FoldRow>
  );
}
