// Las medidas de hoy: empiezan en las de la última vez y se mueven de a medio centímetro, o se escriben.
import { View } from 'react-native';

import { MEASURES, type MeasureKind, type Measures, cmNumber, parseCm, stepCm } from '@/domain/body-log';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ShortField } from '@/ui/fields';
import { Warning } from '@/ui/pieces';
import { Button, Card, IconButton, Txt, withTypeface } from '@/ui/primitives';

export type MeasureTexts = Partial<Record<MeasureKind, string>>;

export function MeasureForm({
  kinds,
  all,
  text,
  onChange,
  problem,
  onSave,
  onCancel,
}: {
  kinds: MeasureKind[];
  all: Measures;
  text: MeasureTexts;
  onChange: (text: MeasureTexts) => void;
  problem: string | null;
  onSave: () => void;
  onCancel: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.bodyLog;
  const known = MEASURES.some((m) => kinds.includes(m) && all[m].length);
  return (
    <Card style={{ paddingHorizontal: space.lg, paddingTop: 18, paddingBottom: space.lg }}>
      <Txt variant="subheading">{k.form}</Txt>
      <Txt variant="small" muted style={{ marginTop: 2 }}>
        {known ? k.formHint : k.formFirst}
      </Txt>
      <View style={{ marginTop: 10, marginBottom: 14 }}>
        {kinds.map((m, i) => {
          const name = k.kinds[m];
          const now = parseCm(text[m] ?? '');
          const move = (by: number) => now !== null && onChange({ ...text, [m]: cmNumber(stepCm(now, by), t) });
          return (
            <View
              key={m}
              style={{
                paddingVertical: 11,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}>
              <Txt variant="subheading" style={{ flex: 1 }}>
                {name}
              </Txt>
              <ShortField
                accessibilityLabel={k.field(name)}
                value={text[m] ?? ''}
                onChangeText={(v) => onChange({ ...text, [m]: v })}
                keyboardType="decimal-pad"
                placeholder="0"
                style={[withTypeface({ fontSize: 24 }, 600, 112), { width: 96, backgroundColor: 'transparent' }]}
              />
              <IconButton
                icon="remove"
                label={t.today.edit.less(name)}
                filled
                size={20}
                disabled={now === null}
                onPress={() => move(-1)}
              />
              <IconButton
                icon="add"
                label={t.today.edit.more(name)}
                filled
                size={20}
                disabled={now === null}
                onPress={() => move(1)}
              />
            </View>
          );
        })}
      </View>
      {problem ? <Warning style={{ marginBottom: space.md }}>{problem}</Warning> : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button tight title={t.common.save} disabled={!kinds.some((m) => text[m]?.trim())} onPress={onSave} />
        </View>
        <View style={{ flex: 1 }}>
          <Button tight kind="secondary" title={t.common.cancel} onPress={onCancel} />
        </View>
      </View>
    </Card>
  );
}
