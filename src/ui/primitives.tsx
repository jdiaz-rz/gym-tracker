// Componentes base de la interfaz: texto, botón, chip, tarjeta y campo de texto.
import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  View,
  type ViewProps,
} from 'react-native';

import { font, radius, space, touch, useTheme } from '@/theme';

type TxtVariant = keyof typeof font;

export function Txt({
  variant = 'body',
  muted,
  style,
  ...rest
}: TextProps & { variant?: TxtVariant; muted?: boolean }) {
  const c = useTheme();
  const color = muted ? c.textMuted : c.text;
  return <Text style={[font[variant], { color }, style]} {...rest} />;
}

export function Card({ style, ...rest }: ViewProps) {
  const c = useTheme();
  return (
    <View
      style={[{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: radius.md }, style]}
      {...rest}
    />
  );
}

export function Button({
  title,
  subtitle,
  kind = 'primary',
  disabled,
  ...rest
}: Omit<PressableProps, 'children'> & { title: string; subtitle?: string; kind?: 'primary' | 'secondary' }) {
  const c = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? c.accent : 'transparent',
          borderColor: primary ? c.accent : c.border,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        },
      ]}
      {...rest}>
      <Txt style={{ color: primary ? c.onAccent : c.text, fontWeight: '700' }}>{title}</Txt>
      {subtitle ? (
        <Txt variant="small" style={{ color: primary ? c.onAccent : c.textMuted }}>
          {subtitle}
        </Txt>
      ) : null}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? c.text : c.surface,
          borderColor: selected ? c.text : c.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Txt variant="small" style={{ color: selected ? c.background : c.text, fontWeight: '700' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Field({ label, ...rest }: TextInputProps & { label?: string }) {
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
        style={[styles.field, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]}
        {...rest}
      />
    </View>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Txt variant="label" muted style={{ marginTop: space.lg, marginBottom: space.sm }}>
      {children}
    </Txt>
  );
}

/** Marca de acento bajo los títulos de pantalla. */
export function AccentBar() {
  const c = useTheme();
  return <View style={{ width: 28, height: 3, borderRadius: 2, backgroundColor: c.accent }} />;
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch,
    paddingHorizontal: space.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    minHeight: touch,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    fontSize: 16,
  },
});
