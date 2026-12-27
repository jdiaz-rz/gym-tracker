// Componentes base de la interfaz: texto, botón, chip, opciones, tarjeta.
import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps,
} from 'react-native';

import type { WeightUnit } from '@/domain/units';
import { ZoneContext, font, radius, space, touch, typeface, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';

type TxtVariant = keyof typeof font;

/** Cambia el `fontWeight` pedido por el de la letra de la app, que lleva el grosor en su propio ajuste. */
export function withTypeface(style: StyleProp<TextStyle>, weight = 400, width = 100): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const asked = Number(flat.fontWeight);
  return { fontVariant: ['tabular-nums'], ...flat, ...typeface(asked > 0 ? asked : weight, width) };
}

export function Txt({
  variant = 'body',
  muted,
  style,
  ...rest
}: TextProps & { variant?: TxtVariant; muted?: boolean }) {
  const c = useTheme();
  const { weight, width, ...size } = { width: 100, ...font[variant] };
  return <Text style={withTypeface([size, { color: muted ? c.textMuted : c.text }, style], weight, width)} {...rest} />;
}

/** Ancho de una letra del título, según su tamaño (la «m» es más ancha y la «i» más angosta). */
const TITLE_LETTER = 0.69;

/** Título de una pantalla. Los largos (el nombre de un ejercicio) van un poco más pequeños. */
export function ScreenTitle({
  children,
  style,
  room = 312,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  /** Ancho que tiene en el celular más angosto: la palabra más larga se achica para no partirse. */
  room?: number;
}) {
  const variant = children.length > 12 ? 'titleLong' : 'title';
  const longest = Math.max(...children.split(/\s+/).map((w) => w.length));
  const fits = Math.floor(room / (longest * TITLE_LETTER));
  const small = fits < font[variant].fontSize ? { fontSize: fits, lineHeight: Math.round(fits * 1.13) } : null;
  return (
    <Txt accessibilityRole="header" variant={variant} style={[small, style]}>
      {children}
    </Txt>
  );
}

/** Cuánto sale un panel hacia los lados, para que su texto quede casi alineado con el de afuera. */
export const CARD_BLEED = space.md;

export function Card({
  inset,
  style,
  children,
  ...rest
}: ViewProps & { /** Dentro de otro panel o de una fila. */ inset?: boolean }) {
  const c = useTheme();
  return (
    <View
      style={[
        { backgroundColor: c.surface, borderRadius: radius.lg, marginHorizontal: inset ? 0 : -CARD_BLEED },
        style,
      ]}
      {...rest}>
      <ZoneContext value="card">{children}</ZoneContext>
    </View>
  );
}

export function Button({
  title,
  subtitle,
  kind = 'primary',
  icon,
  disabled,
  tight,
  ...rest
}: Omit<PressableProps, 'children'> & {
  title: string;
  subtitle?: string;
  /** `light` es la acción principal que no debe competir con la roja; `filled`, una de dos dentro de un panel. */
  kind?: 'primary' | 'secondary' | 'light' | 'filled';
  icon?: IconName;
  /** Dos en la misma fila: con menos aire y la letra un poco más pequeña. */
  tight?: boolean;
}) {
  const c = useTheme();
  const primary = kind === 'primary';
  const big = primary || kind === 'light';
  // La principal sin nada que guardar se apaga en su propio rojo, para que se siga leyendo.
  const off = primary && disabled;
  const fill = off
    ? c.tone('#2B0D0D')
    : primary
      ? c.accent
      : kind === 'light'
        ? c.text
        : kind === 'filled'
          ? c.surfaceRaised
          : null;
  const ink = off ? c.tone('#B59A9A') : primary ? c.onAccent : kind === 'light' ? c.background : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: big ? 58 : 52,
          borderRadius: big ? 16 : radius.md,
          backgroundColor: fill ?? 'transparent',
          borderColor: fill ?? c.border,
          opacity: disabled && !off ? 0.4 : pressed ? 0.75 : 1,
        },
        tight ? { minHeight: 58, paddingHorizontal: space.md, gap: space.sm } : null,
      ]}
      {...rest}>
      {icon ? <Icon name={icon} size={22} color={ink} mono={primary} /> : null}
      <View style={{ flexShrink: 1, alignItems: 'center' }}>
        <Txt
          variant={tight ? 'small' : big ? 'subheading' : 'body'}
          style={{ color: ink, fontWeight: '600', textAlign: 'center' }}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="small" style={{ color: primary ? c.onAccentMuted : c.textMuted, textAlign: 'center' }}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Botón de solo icono. `label` es lo que lee el lector de pantalla. */
export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  filled,
  grow,
  big,
  square,
  color,
  size = 24,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Con fondo, como − y + dentro de un panel. */
  filled?: boolean;
  /** Tan ancho como quepa. */
  grow?: boolean;
  /** Más grande, para el único número de un panel. */
  big?: boolean;
  /** Un cuadro con fondo sobre la página, como «Editar hoy» junto al título. */
  square?: boolean;
  color?: string;
  size?: number;
}) {
  const c = useTheme();
  const shade = square ? (c.light ? c.surface : c.panel) : filled ? c.control : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={square ? 4 : 2}
      style={({ pressed }) => ({
        width: grow ? undefined : big ? 56 : filled || square ? 44 : touch,
        flex: grow ? 1 : undefined,
        height: big ? 56 : square ? 44 : touch,
        borderRadius: big || square ? radius.md : radius.sm + 2,
        backgroundColor: shade,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}>
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  );
}

/** Botón corto, para varios en una misma línea. */
export function SmallButton({
  title,
  label,
  icon,
  onPress,
  disabled,
  accent,
  light,
  grow,
}: {
  title: string;
  /** Nombre completo para el lector de pantalla, si el título solo no alcanza. */
  label?: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  accent?: boolean;
  /** Fondo claro: la acción principal donde no va el rojo. */
  light?: boolean;
  /** Para dos o más que se reparten el ancho. */
  grow?: boolean;
}) {
  const c = useTheme();
  const fill = accent ? c.accent : light ? c.text : null;
  const ink = accent ? c.onAccent : light ? c.background : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.small,
        grow ? { flex: 1, minHeight: touch, paddingHorizontal: 6 } : null,
        {
          borderColor: fill ?? c.border,
          backgroundColor: fill ?? 'transparent',
          opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
        },
      ]}>
      {icon ? <Icon name={icon} size={20} color={ink} mono={accent} /> : null}
      <Txt variant="small" style={{ flexShrink: 1, fontWeight: '600', color: ink, textAlign: 'center' }}>
        {title}
      </Txt>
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
          backgroundColor: selected ? c.text : 'transparent',
          borderColor: selected ? c.text : c.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Txt variant="small" style={{ color: selected ? c.background : c.text, fontWeight: '600' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Pocas opciones cortas y siempre una elegida, en una sola barra. */
export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const c = useTheme();
  // Los siete días de la semana solo caben en un celular repartidos por igual y sin aire a los lados.
  const tight = options.length > 5;
  return (
    <View style={{ flexDirection: 'row', padding: 4, borderRadius: radius.md, backgroundColor: c.surfaceRaised }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: tight ? 0 : 'auto',
              minWidth: tight ? 0 : 46,
              minHeight: 44,
              paddingHorizontal: tight ? 0 : space.sm,
              borderRadius: radius.sm,
              backgroundColor: on ? c.text : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}>
            <Txt
              variant="small"
              style={{ color: on ? c.background : c.textSoft, fontWeight: '600', textAlign: 'center' }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** kg o lb. Con ancho fijo: suelto en una fila, Android lo estira y tapa lo de al lado. */
export function UnitSegments({ value, onChange }: { value: WeightUnit; onChange: (unit: WeightUnit) => void }) {
  return (
    <View style={{ width: 96 }}>
      <Segments options={UNITS} value={value} onChange={onChange} />
    </View>
  );
}

const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
] as const;

/** Círculo que se llena al marcarlo. */
export function CheckMark({ on, size = 24 }: { on: boolean; size?: number }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1,
        borderColor: on ? c.accent : c.tone('#4A4A4A'),
        backgroundColor: on ? c.accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {on ? <Icon name="check" size={size * 0.67} color={c.onAccent} mono /> : null}
    </View>
  );
}

/** Título de una sección dentro de la pantalla. */
export function SectionLabel({
  children,
  actions,
}: {
  children: ReactNode;
  /** Botones al lado del título. */
  actions?: ReactNode;
}) {
  const around = { marginTop: space.xxl, marginBottom: space.md };
  const title = (
    <Txt accessibilityRole="header" variant="heading" style={actions ? { flex: 1 } : around}>
      {children}
    </Txt>
  );
  if (!actions) return title;
  return (
    <View style={[around, { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm }]}>
      {title}
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
