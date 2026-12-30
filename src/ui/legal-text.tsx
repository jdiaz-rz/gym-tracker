// Los textos legales completos, la política de datos y las condiciones de uso: en su pantalla y dentro del aviso del comienzo.
import { ScrollView, View } from 'react-native';

import { fullDayMonth } from '@/domain/logging';
import { POLICY } from '@/domain/privacy';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

export type LegalId = 'politica' | 'condiciones';

export function LegalText({ id }: { id: LegalId }) {
  const c = useTheme();
  const t = useT();
  const k = t.privacy.policy;
  const sections = id === 'politica' ? k.sections(POLICY.responsible, POLICY.email) : t.terms.sections;
  return (
    <View style={{ gap: space.xl }}>
      <Txt variant="small" muted>
        {k.version(POLICY.version, fullDayMonth(POLICY.from, '', t))}
      </Txt>
      {sections.map((s) => (
        <View key={s.title} style={{ gap: space.sm }}>
          <Txt variant="heading" accessibilityRole="header">
            {s.title}
          </Txt>
          {s.text.map((p) => (
            <Txt key={p} style={{ lineHeight: 23, color: c.textSoft }}>
              {p}
            </Txt>
          ))}
        </View>
      ))}
    </View>
  );
}

export function LegalScreen({ id }: { id: LegalId }) {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: space.md }}>
        {id === 'politica' ? t.privacy.policy.title : t.terms.title}
      </ScreenTitle>
      <LegalText id={id} />
    </ScrollView>
  );
}
