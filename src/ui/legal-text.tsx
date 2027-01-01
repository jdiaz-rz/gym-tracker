// La política de datos y las condiciones de uso, juntas: se cambia de una a otra arriba y cada parte se abre al tocarla.
// Van en su pantalla y dentro del aviso del comienzo.
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { fullDayMonth } from '@/domain/logging';
import { POLICY } from '@/domain/privacy';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, CARD_BLEED, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { Segments } from '@/ui/segments';
import { FoldRow, RowsCard } from '@/ui/setting-rows';

export type LegalId = 'politica' | 'condiciones';

export function LegalText({ first }: { first: LegalId }) {
  const t = useT();
  const { policy, legal } = t.privacy;
  const [id, setId] = useState(first);
  const sections = id === 'politica' ? policy.sections(POLICY.responsible, POLICY.email) : t.terms.sections;
  return (
    <View>
      <View style={{ marginHorizontal: -CARD_BLEED }}>
        <Segments
          options={[
            { value: 'politica', label: policy.title },
            { value: 'condiciones', label: t.terms.title },
          ]}
          value={id}
          onChange={setId}
        />
      </View>
      <Txt variant="small" muted style={{ marginTop: 14, marginBottom: space.md }}>
        {id === 'politica' ? policy.version(POLICY.version, fullDayMonth(POLICY.from, '', t)) : t.terms.intro}
      </Txt>
      <Sections key={id} sections={sections} openAll={legal.openAll} closeAll={legal.closeAll} />
    </View>
  );
}

function Sections({
  sections,
  openAll,
  closeAll,
}: {
  sections: { title: string; text: string[] }[];
  openAll: string;
  closeAll: string;
}) {
  const c = useTheme();
  const [open, setOpen] = useState<number[]>([0]);
  const all = open.length === sections.length;
  return (
    <>
      <RowsCard style={{ paddingVertical: 0 }}>
        {sections.map((s, i) => (
          <FoldRow
            key={s.title}
            title={s.title}
            open={open.includes(i)}
            onToggle={() => setOpen(open.includes(i) ? open.filter((x) => x !== i) : [...open, i])}>
            <View style={{ gap: space.md }}>
              {s.text.map((p) => (
                // Se puede copiar: ahí está el correo.
                <Txt key={p} selectable style={{ lineHeight: 23, color: c.textSoft }}>
                  {p}
                </Txt>
              ))}
            </View>
          </FoldRow>
        ))}
      </RowsCard>
      <View style={{ marginTop: space.lg, marginHorizontal: -CARD_BLEED }}>
        <Button
          kind="secondary"
          title={all ? closeAll : openAll}
          onPress={() => setOpen(all ? [] : sections.map((_, i) => i))}
        />
      </View>
    </>
  );
}

export function LegalScreen() {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: space.lg }}>{t.privacy.legal.title}</ScreenTitle>
      <LegalText first="politica" />
    </ScrollView>
  );
}
