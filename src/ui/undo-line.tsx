// Una línea que dice lo que se acaba de hacer, con «Deshacer» al lado.
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';

export function UndoLine({ text, onUndo, style }: { text: string; onUndo: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[{ minHeight: 48, flexDirection: 'row', alignItems: 'center' }, style]}>
      <Txt variant="small" muted style={{ flex: 1 }}>
        {text}
      </Txt>
      <Pressable
        accessibilityRole="button"
        onPress={onUndo}
        style={({ pressed }) => ({
          minHeight: 48,
          paddingLeft: space.md,
          justifyContent: 'center',
          opacity: pressed ? 0.6 : 1,
        })}>
        <Txt variant="small" style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
          {t.today.screen.undo}
        </Txt>
      </Pressable>
    </View>
  );
}
