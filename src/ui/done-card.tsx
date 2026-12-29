// Lo que se acaba de hacer, con su chulo rojo y «Deshacer» al lado.
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';

export function DoneCard({
  title,
  note,
  onUndo,
  style,
}: {
  title: string;
  note?: string;
  onUndo?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Card
      accessibilityLiveRegion="polite"
      style={[
        {
          minHeight: 68,
          paddingVertical: space.sm + 2,
          paddingLeft: space.lg,
          paddingRight: space.sm,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        },
        style,
      ]}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: c.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name="check" size={20} color={c.onAccent} mono />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="subheading">{title}</Txt>
        {note ? (
          <Txt variant="small" muted>
            {note}
          </Txt>
        ) : null}
      </View>
      {onUndo ? (
        <Pressable
          accessibilityRole="button"
          onPress={onUndo}
          style={({ pressed }) => ({
            minHeight: touch,
            paddingHorizontal: space.sm + 2,
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}>
          <Txt style={{ fontWeight: '600', textDecorationLine: 'underline' }}>{t.today.screen.undo}</Txt>
        </Pressable>
      ) : null}
    </Card>
  );
}
