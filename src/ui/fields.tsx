// Campos para escribir: el normal, el corto que va en un renglón y el de buscar.
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Icon } from '@/ui/icon';
import { Txt, withTypeface } from '@/ui/primitives';

export function Field({
  label,
  strong,
  ...rest
}: TextInputProps & {
  label?: string;
  /** Para el nombre de lo que se edita: letra más grande y gruesa. */ strong?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      {label ? (
        <Txt variant="label" muted>
          {label}
        </Txt>
      ) : null}
      <TextInput
        placeholderTextColor={c.textFaint}
        style={[
          styles.field,
          strong ? withTypeface({ fontSize: 17 }, 600) : withTypeface({ fontSize: 16 }),
          {
            color: c.text,
            backgroundColor: strong ? c.panel : c.surfaceRaised,
            minHeight: strong ? 56 : 52,
            paddingVertical: rest.multiline ? 14 : 0,
          },
        ]}
        {...rest}
      />
    </View>
  );
}

/** Campo corto dentro de un renglón, con el número a la derecha. */
export function ShortField(props: TextInputProps) {
  const c = useTheme();
  return (
    <CenteredInput
      placeholderTextColor={c.textFaint}
      style={[
        withTypeface({ fontSize: 17 }),
        {
          minHeight: 48,
          paddingHorizontal: 14,
          borderRadius: radius.md,
          backgroundColor: c.control,
          color: c.text,
          textAlign: 'right',
        },
      ]}
      {...props}
    />
  );
}

/** El número principal de una pantalla, muy grande y con su raya debajo. */
export function BigNumberField(props: TextInputProps) {
  const c = useTheme();
  return (
    <CenteredInput
      placeholderTextColor="#5A5A5A"
      style={[
        withTypeface({ fontSize: 56, letterSpacing: -1.1 }, 600, 118),
        { height: 80, padding: 0, borderBottomWidth: 1, borderBottomColor: '#4A4A4A', color: c.text },
      ]}
      {...props}
    />
  );
}

/** Campo para buscar, con su lupa. */
export function SearchField(props: TextInputProps) {
  const c = useTheme();
  return (
    <View
      style={{
        minHeight: 54,
        paddingHorizontal: space.lg,
        borderRadius: 16,
        backgroundColor: c.surfaceRaised,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}>
      <Icon name="search" size={22} color={c.textMuted} mono />
      <TextInput
        placeholderTextColor={c.textMuted}
        accessibilityLabel={props.placeholder}
        returnKeyType="search"
        style={[withTypeface({ fontSize: 16 }), { flex: 1, minHeight: 54, color: c.text }]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
  },
});
