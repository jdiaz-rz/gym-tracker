// Fecha de nacimiento en tres casillas con su nombre debajo: día, mes y año.
import { View } from 'react-native';

import type { DateText } from '@/domain/profile';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Txt, withTypeface } from '@/ui/primitives';

const PARTS = ['day', 'month', 'year'] as const;

export function BirthDateFields({
  value,
  onChange,
  onSubmit,
}: {
  value: DateText;
  onChange: (value: DateText) => void;
  onSubmit: () => void;
}) {
  const c = useTheme();
  const k = useT().profile;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {PARTS.map((part) => (
        <View key={part} style={{ flex: part === 'year' ? 1.5 : 1, gap: space.xs }}>
          <CenteredInput
            value={value[part]}
            onChangeText={(text) => onChange({ ...value, [part]: text })}
            onSubmitEditing={onSubmit}
            placeholder={part === 'year' ? '1998' : '00'}
            placeholderTextColor={c.textFaint}
            keyboardType="number-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={part === 'year' ? 4 : 2}
            accessibilityLabel={`${k.birthDate}, ${k[part]}`}
            style={[
              withTypeface({ fontSize: 17 }, 600),
              {
                width: '100%',
                height: 52,
                padding: 0,
                borderRadius: radius.md,
                textAlign: 'center',
                color: c.text,
                backgroundColor: c.control,
              },
            ]}
          />
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {k[part]}
          </Txt>
        </View>
      ))}
    </View>
  );
}
