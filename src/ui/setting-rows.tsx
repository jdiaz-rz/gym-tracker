// Las piezas de Ajustes: el panel de renglones, el renglón que abre un apartado o que se prende y apaga, y las
// opciones que se eligen como cuadros.
import { Children, type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Card, CheckMark, Txt } from '@/ui/primitives';
import { Switch } from '@/ui/rows';

/** Un panel con sus renglones separados por una raya. */
export function RowsCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <Card style={[{ paddingVertical: space.xs, paddingHorizontal: space.lg }, style]}>
      {Children.toArray(children).map((row, i) => (
        <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
          {row}
        </View>
      ))}
    </Card>
  );
}

/** Con `on` es un interruptor; sin `onPress`, solo informa. */
export function SettingRow({
  icon,
  title,
  detail,
  value,
  on,
  ready,
  tight,
  faint,
  warn,
  plain,
  below,
  onPress,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
  /** Cómo está ahora, a la derecha. */
  value?: string;
  on?: boolean;
  /** Con un visto a la derecha: ya está. */
  ready?: boolean;
  /** Más bajo, para dejarle espacio a otra cosa. */
  tight?: boolean;
  /** Apagado: ahora no se puede usar. */
  faint?: boolean;
  /** `value`, o si no hay `detail`, pide atención. */
  warn?: boolean;
  /** Hace algo aquí mismo: no lleva a otra pantalla. */
  plain?: boolean;
  /** Un dibujo debajo, dentro del mismo renglón. */
  below?: ReactNode;
  onPress?: () => void;
}) {
  const c = useTheme();
  const isSwitch = on !== undefined;
  const body = (
    <>
      {icon ? <Icon name={icon} size={28} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {detail ? (
          <Txt variant="small" style={{ color: warn && !value ? c.warning : c.textMuted }}>
            {detail}
          </Txt>
        ) : null}
      </View>
    </>
  );
  const look = { ...ROW, minHeight: tight ? 54 : 70, paddingVertical: tight ? space.sm : space.md };
  if (!onPress)
    return (
      <View style={[look as object, faint ? { opacity: 0.6 } : null]}>
        {body}
        {ready ? <CheckMark on size={30} /> : null}
      </View>
    );
  const row = (
    <>
      {body}
      <RowValue warn={warn}>{value}</RowValue>
      {isSwitch ? <Switch on={on} /> : plain ? null : <Icon name="forward" size={20} />}
    </>
  );
  return (
    <Pressable
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityLabel={isSwitch ? title : undefined}
      accessibilityState={isSwitch ? { checked: on } : undefined}
      onPress={onPress}
      style={({ pressed }) => [below ? null : (look as object), { opacity: pressed ? 0.6 : 1 }]}>
      {below ? (
        <>
          <View style={look as object}>{row}</View>
          <View style={{ paddingBottom: space.lg }}>{below}</View>
        </>
      ) : (
        row
      )}
    </Pressable>
  );
}

const ROW = { flexDirection: 'row', alignItems: 'center', gap: 14 } as const;

function RowValue({ warn, children }: { warn?: boolean; children?: string }) {
  const c = useTheme();
  if (!children) return null;
  return (
    <Txt variant="small" style={{ fontWeight: '600', color: warn ? c.warning : c.textSoft }}>
      {children}
    </Txt>
  );
}

/** Si un renglón está abierto, y cómo se abre o se cierra. */
export type Fold = { open: boolean; onToggle: () => void };

/** Un renglón que se abre ahí mismo y muestra lo suyo debajo. */
export function FoldRow({
  icon,
  title,
  value,
  warn,
  open,
  onToggle,
  children,
}: {
  icon?: IconName;
  title: string;
  /** Cómo está ahora, a la derecha. */
  value?: string;
  /** `value` pide atención. */
  warn?: boolean;
  children: ReactNode;
} & Fold) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${title}, ${value}` : title}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => ({
          ...ROW,
          minHeight: icon ? 66 : 60,
          paddingVertical: 10,
          opacity: pressed ? 0.6 : 1,
        })}>
        {icon ? <Icon name={icon} size={28} /> : null}
        <Txt variant="subheading" style={{ flex: 1 }}>
          {title}
        </Txt>
        <RowValue warn={warn}>{value}</RowValue>
        <Icon name={open ? 'up' : 'down'} size={18} />
      </Pressable>
      {open ? <View style={{ paddingBottom: space.lg }}>{children}</View> : null}
    </View>
  );
}

/** Para varios `FoldRow` seguidos: uno abierto a la vez. */
export function useFold<T extends string>() {
  const [open, setOpen] = useState<T | null>(null);
  return (id: T): Fold => ({ open: open === id, onToggle: () => setOpen(open === id ? null : id) });
}

/** Un cuadro que se elige: claro cuando está elegido. Lo de adentro recibe el color de la letra. */
export function Choice({
  selected,
  onPress,
  children,
  minHeight,
  center,
  label,
}: {
  selected: boolean;
  onPress: () => void;
  children: (ink: { text: string; soft: string }) => ReactNode;
  minHeight?: number;
  center?: boolean;
  label?: string;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight,
        padding: center ? space.sm : 14,
        borderRadius: radius.md,
        backgroundColor: selected ? c.text : c.surfaceRaised,
        alignItems: center ? 'center' : 'stretch',
        justifyContent: center ? 'center' : 'space-between',
        opacity: pressed ? 0.75 : 1,
      })}>
      {children(selected ? { text: c.background, soft: c.tone('#4A4A4A') } : { text: c.text, soft: c.textMuted })}
    </Pressable>
  );
}

/** Por qué se puede confiar: un dibujo, la frase y lo que quiere decir. */
export function Reason({
  icon,
  title,
  text,
  tight,
}: {
  icon: IconName;
  title: string;
  text: string;
  /** Con menos aire, para que la pantalla quepa sin deslizar. */
  tight?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: tight ? 13 : 15, flexDirection: 'row', gap: 14 }}>
      <Icon name={icon} size={28} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {text}
        </Txt>
      </View>
    </View>
  );
}
