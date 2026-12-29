// Un número grande para escribir, con − y + debajo: la carga y las repeticiones de una serie.
import { type KeyboardTypeOptions, Pressable, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { Icon } from '@/ui/icon';
import { Txt, withTypeface } from '@/ui/primitives';

export function BigNumber({
  label,
  a11y,
  value,
  placeholder,
  keyboardType,
  onChange,
  onSubmit,
  up,
  down,
  onStep,
}: {
  label: string;
  a11y: string;
  value: string;
  placeholder: string;
  keyboardType: KeyboardTypeOptions;
  onChange: (text: string) => void;
  onSubmit?: () => void;
  up: string;
  down: string;
  onStep: (sign: 1 | -1) => void;
}) {
  const c = useTheme();
  const button = (icon: 'remove' | 'add', name: string, sign: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={() => onStep(sign)}
      style={({ pressed }) => ({
        flex: 1,
        height: 50,
        borderRadius: radius.sm + 2,
        backgroundColor: pressed ? c.border : c.control,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Icon name={icon} size={24} mono />
    </Pressable>
  );
  // Un peso con decimales ("102,5") no cabe al tamaño de los demás.
  const fontSize = value.length > 5 ? 36 : value.length > 4 ? 44 : 54;
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <Input
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={c.tone('#4A4A4A')}
        accessibilityLabel={a11y}
        selectTextOnFocus
        style={withTypeface(
          {
            height: 70,
            marginBottom: space.sm,
            padding: 0,
            color: c.tone('#FFFFFF'),
            fontSize,
            letterSpacing: -0.02 * fontSize,
          },
          600,
          118,
        )}
      />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {button('remove', down, -1)}
        {button('add', up, 1)}
      </View>
    </View>
  );
}
