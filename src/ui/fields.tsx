// Campos para escribir: el normal, el corto que va en un renglón y el de buscar.
import { StyleSheet, type TextInputProps, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { CenteredInput } from '@/ui/centered-input';
import { Icon } from '@/ui/icon';
import { CARD_BLEED, IconButton, Txt, withTypeface } from '@/ui/primitives';

export function Field({
  label,
  strong,
  wide,
  dark,
  ...rest
}: TextInputProps & {
  label?: string;
  /** Tan ancho como los paneles, suelto en la pantalla. */
  wide?: boolean;
  /** Dentro de un panel que flota. */
  dark?: boolean;
  /** Para el nombre de lo que se edita: letra más grande y gruesa. */ strong?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: wide || dark ? 6 : space.xs, marginHorizontal: wide ? -CARD_BLEED : 0 }}>
      {label ? (
        <Txt variant="label" muted style={{ marginLeft: wide ? CARD_BLEED : 0 }}>
          {label}
        </Txt>
      ) : null}
      <Input
        placeholderTextColor={c.textFaint}
        // Un nombre largo pasa a otra línea en vez de cortarse.
        multiline={strong}
        submitBehavior={strong ? 'blurAndSubmit' : undefined}
        style={[
          styles.field,
          strong ? withTypeface({ fontSize: 17 }, 600) : withTypeface({ fontSize: wide || dark ? 17 : 16 }),
          {
            color: c.text,
            backgroundColor: dark
              ? c.tone('#0F0F0F')
              : (strong || (wide && rest.multiline)) && !c.light
                ? c.panel
                : c.field,
            minHeight: wide && rest.multiline ? 104 : strong || wide || dark ? 56 : 52,
            paddingVertical: strong || rest.multiline ? 14 : 0,
            textAlignVertical: rest.multiline ? 'top' : 'center',
          },
        ]}
        {...rest}
        onChangeText={(text) => rest.onChangeText?.(strong ? text.replace(/\n+/g, ' ') : text)}
      />
    </View>
  );
}

/** Campo corto dentro de un renglón, con el número a la derecha. */
export function ShortField({ style, ...props }: TextInputProps) {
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
        style,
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
      placeholderTextColor={c.tone('#5A5A5A')}
      style={[
        withTypeface({ fontSize: 56, letterSpacing: -1.1 }, 600, 118),
        { height: 80, padding: 0, borderBottomWidth: 1, borderBottomColor: c.tone('#4A4A4A'), color: c.text },
      ]}
      {...props}
    />
  );
}

/** El mismo, con − y + a la derecha. */
export function BigStepField({
  value,
  onChangeText,
  less,
  more,
  onStep,
  plain,
  ...rest
}: TextInputProps & {
  /** Lo que leen − y + en el lector de pantalla. */
  less: string;
  more: string;
  onStep: (sign: 1 | -1) => void;
  /** Sin la raya de abajo. */
  plain?: boolean;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        paddingBottom: plain ? 0 : 10,
        borderBottomWidth: plain ? 0 : 1,
        borderBottomColor: c.tone('#333333'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}>
      <Input
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={c.textFaint}
        style={[
          withTypeface({ fontSize: 54, letterSpacing: -1.1 }, 600, 118),
          { flex: 1, minWidth: 0, height: 66, padding: 0, color: c.text },
        ]}
        {...rest}
      />
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <IconButton filled icon="remove" size={20} label={less} onPress={() => onStep(-1)} />
        <IconButton filled icon="add" size={20} label={more} onPress={() => onStep(1)} />
      </View>
    </View>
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
        backgroundColor: c.field,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}>
      <Icon name="search" size={22} color={c.textMuted} mono />
      <Input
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
