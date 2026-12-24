// El botón más grande de la app, para tocarlo sin mirar mucho mientras se graba una salida.
import { Pressable, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

export const BIG_BUTTON: ViewStyle = {
  flex: 1,
  minHeight: 78,
  borderRadius: 22,
  overflow: 'hidden',
  flexDirection: 'row',
  gap: 10,
  alignItems: 'center',
  justifyContent: 'center',
};

export function BigButton({
  title,
  icon,
  disabled,
  onPress,
}: {
  title: string;
  icon: IconName;
  disabled?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [BIG_BUTTON, { backgroundColor: c.text, opacity: disabled ? 0.5 : pressed ? 0.75 : 1 }]}>
      <Icon name={icon} size={icon === 'go' ? 22 : 28} color={c.background} />
      <Txt variant="heading" style={{ fontSize: 19, letterSpacing: 0, color: c.background }}>
        {title}
      </Txt>
    </Pressable>
  );
}
