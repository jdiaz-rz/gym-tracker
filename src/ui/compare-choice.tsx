// Con quién comparar la fuerza: dos cuadros con su cuerpo de frente y de espalda.
import { Pressable, View } from 'react-native';
import Svg from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import type { FlatSide } from '@/domain/body-2d';
import { FIGURES } from '@/domain/figures-2d';
import type { Sex } from '@/domain/profile';
import { space, useTheme } from '@/theme';
import { FlatDrawing } from '@/ui/body-flat';
import { COMPARE } from '@/ui/body-tones';
import { Txt } from '@/ui/primitives';
import type { Tones } from '@/ui/rank-colors';

function FigureDrawing({ side }: { side: FlatSide }) {
  const gray = COMPARE[useTheme().light ? 'light' : 'dark'];
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, gray])) as Record<Muscle, Tones>;
  return (
    <Svg width={50} height={140} viewBox="26 2 148 414">
      <FlatDrawing drawing={side} colors={colors} plain={gray} selected={null} />
    </Svg>
  );
}

export function CompareChoice({
  sex,
  label,
  selected,
  onPress,
}: {
  sex: Sex;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        paddingTop: 18,
        paddingBottom: 14,
        paddingHorizontal: space.sm,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: selected ? c.text : c.panel,
        backgroundColor: c.panel,
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View style={{ flexDirection: 'row', gap: space.sm, pointerEvents: 'none' }}>
        <FigureDrawing side={FIGURES[sex].front} />
        <FigureDrawing side={FIGURES[sex].back} />
      </View>
      <Txt style={{ fontWeight: '600', textAlign: 'center' }}>{label}</Txt>
    </Pressable>
  );
}
