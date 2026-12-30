// Las piezas de Ajustes: el panel de renglones, el renglón que abre un apartado o que se prende y apaga, y las
// opciones que se eligen como cuadros.
import { Children, type ReactNode } from 'react';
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
  /** Un dibujo debajo, dentro del mismo renglón. */
  below?: ReactNode;
  onPress?: () => void;
}) {
  const isSwitch = on !== undefined;
  const body = (
    <>
      {icon ? <Icon name={icon} size={28} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
    </>
  );
  const look = {
    minHeight: tight ? 54 : 74,
    paddingVertical: tight ? space.sm : space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  };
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
      {value ? <Txt style={{ fontWeight: '600' }}>{value}</Txt> : null}
      {isSwitch ? <Switch on={on} /> : <Icon name="forward" size={20} />}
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
export function Reason({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: space.lg, flexDirection: 'row', gap: space.lg }}>
      <Icon name={icon} size={28} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" style={{ color: c.textSoft }}>
          {text}
        </Txt>
      </View>
    </View>
  );
}
