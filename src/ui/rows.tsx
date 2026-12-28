// Lo que se toca entero: renglones con interruptor o para ir a otra parte, y botones cuadrados con icono.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

/** Renglón con un interruptor: tocar cualquier parte lo cambia. */
export function SwitchRow({
  title,
  detail,
  value,
  onChange,
}: {
  title: string;
  detail?: string;
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => ({
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '500' }}>{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
      <Switch on={value} />
    </Pressable>
  );
}

/** Solo el dibujo del interruptor; lo toca el renglón que lo lleva. */
export function Switch({ on }: { on: boolean }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: 52,
        height: 32,
        padding: 3,
        borderRadius: 16,
        backgroundColor: on ? c.switchOn : c.switchOff,
        alignItems: on ? 'flex-end' : 'flex-start',
      }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.light ? c.onAccent : c.text }} />
    </View>
  );
}

/** Renglón que lleva a otra parte: icono, texto y una raya arriba. */
export function LinkRow({
  icon,
  title,
  detail,
  strong,
  panel,
  plain,
  wide,
  onPress,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
  /** Con el texto grueso y la flecha a la derecha. */
  strong?: boolean;
  /** Dentro de un panel: `abre` otra cosa, con una flecha tenue a la derecha, o `hace` algo ahí mismo. */
  panel?: 'abre' | 'hace';
  /** Sin la raya de arriba. */
  plain?: boolean;
  /** Con la raya tan ancha como los paneles. */
  wide?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: panel ? 60 : 58,
        marginHorizontal: wide ? -space.md : 0,
        paddingHorizontal: wide ? space.md : 0,
        paddingVertical: space.sm,
        borderTopWidth: plain ? 0 : 1,
        borderTopColor: panel ? c.border : c.line,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      {icon ? <Icon name={icon} size={26} /> : null}
      <View style={{ flex: 1 }}>
        <Txt style={strong ? { fontWeight: '600' } : panel ? { fontWeight: '500' } : null}>{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
      {strong ? <Icon name="forward" size={22} /> : null}
      {panel === 'abre' ? <Icon name="forward" size={20} color={c.tone('#8F8F8F')} /> : null}
    </Pressable>
  );
}

/** Lo mismo dentro de un panel: con su icono y una línea que lo resume. La raya la pone `RowsCard`. */
export function FoldRow({
  icon,
  title,
  detail,
  children,
}: {
  icon: IconName;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 72,
          paddingVertical: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name={icon} size={30} />
        <View style={{ flex: 1, gap: 1 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="small" muted>
            {detail}
          </Txt>
        </View>
        <Icon name={open ? 'up' : 'down'} size={20} />
      </Pressable>
      {open ? <View style={{ paddingLeft: 44, paddingBottom: space.lg, gap: space.sm }}>{children}</View> : null}
    </View>
  );
}

/** Renglón que se abre y muestra lo que lleva dentro. */
export function Fold({
  title,
  last,
  children,
}: {
  title: string;
  /** También con raya debajo. */
  last?: boolean;
  children: ReactNode;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderBottomWidth: last ? 1 : 0, borderColor: c.line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: pressed ? 0.6 : 1,
        })}>
        <Txt style={{ fontWeight: '600' }}>{title}</Txt>
        <Icon name={open ? 'up' : 'down'} size={22} />
      </Pressable>
      {open ? <View style={{ paddingBottom: 10 }}>{children}</View> : null}
    </View>
  );
}

/** Botón cuadrado con el icono arriba, para poner dos o tres en fila. `compact`: más bajo y centrado. */
export function Tile({
  icon,
  title,
  onPress,
  disabled,
  compact,
}: {
  icon: IconName;
  title: string;
  onPress: () => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: compact ? 76 : 104,
        paddingHorizontal: compact ? space.xs : 14,
        paddingVertical: compact ? space.sm : 14,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: radius.md,
        alignItems: compact ? 'center' : 'stretch',
        justifyContent: compact ? 'center' : 'space-between',
        gap: compact ? 6 : space.md,
        opacity: disabled ? 0.35 : pressed ? 0.6 : 1,
      })}>
      <Icon name={icon} size={compact ? 24 : 28} />
      <Txt
        variant="small"
        style={{ fontWeight: compact ? '600' : '500', lineHeight: 18, textAlign: compact ? 'center' : 'left' }}>
        {title}
      </Txt>
    </Pressable>
  );
}
