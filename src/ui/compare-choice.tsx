// Con quién comparar la fuerza: dos cuadros con su cuerpo de frente y de espalda.
import { Pressable, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { FIGURES, type Figure } from '@/domain/figures-2d';
import type { Sex } from '@/domain/profile';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

function FigureDrawing({ figure }: { figure: Figure }) {
  const half = figure.half.map((s) => <Path key={s.d} d={s.d} fill={s.fill} fillOpacity={s.opacity} />);
  return (
    <Svg width={50} height={140} viewBox="26 2 148 414">
      {half}
      <G transform="translate(200 0) scale(-1 1)">{half}</G>
      {figure.whole.map((s) => (
        <Path key={s.d} d={s.d} fill={s.fill} fillOpacity={s.opacity} />
      ))}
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
        borderColor: selected ? c.text : c.surfaceRaised,
        backgroundColor: c.surfaceRaised,
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View style={{ flexDirection: 'row', gap: space.sm, pointerEvents: 'none' }}>
        {FIGURES[sex].map((f, i) => (
          <FigureDrawing key={i} figure={f} />
        ))}
      </View>
      <Txt style={{ fontWeight: '600', textAlign: 'center' }}>{label}</Txt>
    </Pressable>
  );
}
