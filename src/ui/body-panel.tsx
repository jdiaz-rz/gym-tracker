// El cuerpo grande, de frente y de espalda, para elegir una parte tocándola. Debajo dice cuál es la elegida.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { FLAT_VIEW } from '@/domain/body-2d';
import type { Spot } from '@/domain/body-spots';
import { space, useTheme } from '@/theme';
import { FlatFigure } from '@/ui/body-flat';
import { useTint } from '@/ui/body-tint';
import { OFF } from '@/ui/body-tones';
import { useFigure } from '@/ui/current-figure';
import { Card, Txt } from '@/ui/primitives';
import type { Tones } from '@/ui/rank-colors';

export function BodyPanel({
  muscle,
  spots,
  text,
  width = 108,
  onTouch,
  children,
}: {
  /** El que va en rojo. */
  muscle: Muscle | null;
  /** Los puntos en ámbar de una articulación. */
  spots?: Spot[];
  text: string;
  width?: number;
  onTouch: (spot: Spot, muscle: Muscle | null) => void;
  children?: ReactNode;
}) {
  const figure = useFigure();
  const off = OFF[useTheme().light ? 'light' : 'dark'];
  const { lit } = useTint().tones;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, m === muscle ? lit : off])) as Record<Muscle, Tones>;
  return (
    <Card style={{ paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: space.lg }}>
      <GestureHandlerRootView
        style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={text}>
        {[false, true].map((back) => (
          <View key={String(back)} style={{ width, height: (width * FLAT_VIEW.height) / FLAT_VIEW.width }}>
            <FlatFigure
              drawing={back ? figure.back : figure.front}
              colors={colors}
              plain={off}
              selected={null}
              spots={spots?.filter((s) => s.back === back)}
              onSelect={(m, x, y) => onTouch({ back, x, y }, m)}
            />
          </View>
        ))}
      </GestureHandlerRootView>
      <Txt variant="subheading" style={{ marginTop: 14, textAlign: 'center' }}>
        {text}
      </Txt>
      {children}
    </Card>
  );
}
