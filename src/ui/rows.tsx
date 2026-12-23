// Renglones que se tocan enteros: con interruptor y para ir a otra parte.
import { Pressable, View } from 'react-native';

import { space, useTheme } from '@/theme';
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
  const c = useTheme();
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
      <View
        style={{
          width: 52,
          height: 32,
          padding: 3,
          borderRadius: 16,
          backgroundColor: value ? c.switchOn : c.switchOff,
          alignItems: value ? 'flex-end' : 'flex-start',
        }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.text }} />
      </View>
    </Pressable>
  );
}

/** Renglón que lleva a otra parte: icono, texto y una raya arriba. */
export function LinkRow({
  icon,
  title,
  detail,
  onPress,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 58,
        paddingVertical: space.sm,
        borderTopWidth: 1,
        borderTopColor: c.line,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      {icon ? <Icon name={icon} size={26} /> : null}
      <View style={{ flex: 1 }}>
        <Txt>{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}
