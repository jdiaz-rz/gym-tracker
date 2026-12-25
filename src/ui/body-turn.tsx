// El cuerpo en 3D: se gira con el dedo o con el botón y avisa qué músculo se tocó.
import { lazy, useRef, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

import { useT } from '@/i18n';
import type { Muscle } from '@/domain/anatomy';
import { space, useTheme } from '@/theme';
import type { Pick } from '@/ui/body-scene';
import { useFigureSex } from '@/ui/current-figure';
import { SafeScene } from '@/ui/safe-scene';
import type { Look } from '@/ui/scene-parts';
import { SmallButton } from '@/ui/primitives';

// La parte pesada del 3D no se carga hasta que se muestra el cuerpo.
const BodyScene = lazy(() => import('@/ui/body-scene'));

/** Un poco de lado: se nota que tiene volumen. */
const FRONT: Look = { yaw: -0.3, pitch: 0.04, zoom: 1 };
const BACK: Look = { ...FRONT, yaw: Math.PI - 0.3 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function BodyTurn({
  colors,
  selected,
  onSelect,
  label,
}: {
  colors: Record<Muscle, string>;
  selected: Muscle | null;
  onSelect: (muscle: Muscle | null) => void;
  label: string;
}) {
  const c = useTheme();
  const k = useT().body3d;
  const sex = useFigureSex();
  const [back, setBack] = useState(false);
  const look = useRef<Look>({ ...FRONT });
  const from = useRef<Look>({ ...FRONT });
  const size = useRef({ width: 1, height: 1 });
  const redraw = useRef<() => void>(() => {});
  const pick = useRef<Pick>(() => null);

  const turn = () => {
    look.current = { ...(back ? FRONT : BACK) };
    setBack(!back);
    redraw.current();
  };
  // De lado gira el cuerpo; hacia arriba o abajo se sigue moviendo la pantalla.
  const pan = usePanGesture({
    disableReanimated: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      from.current = { ...look.current };
    },
    onUpdate: (e) => {
      look.current.yaw = from.current.yaw - e.translationX * 0.012;
      look.current.pitch = clamp(from.current.pitch + e.translationY * 0.006, -0.3, 0.7);
      redraw.current();
    },
    onDeactivate: () => setBack(Math.cos(look.current.yaw) < 0),
  });
  const tap = useTapGesture({
    disableReanimated: true,
    maxDistance: 8,
    onActivate: (e) => onSelect(pick.current(e.x / size.current.width, e.y / size.current.height)),
  });
  const gestures = useSimultaneousGestures(pan, tap);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <GestureDetector gesture={gestures} touchAction="pan-y">
        <View
          style={{ flex: 1 }}
          onLayout={(e: LayoutChangeEvent) => {
            size.current = e.nativeEvent.layout;
          }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={label}>
          {/* El dibujo no recibe toques: los maneja el gesto de arriba y así la pantalla se puede deslizar. */}
          <View style={{ flex: 1, pointerEvents: 'none' }}>
            <SafeScene>
              {(guard) => (
                <BodyScene
                  sex={sex}
                  colors={colors}
                  selected={selected}
                  lookRef={look}
                  redrawRef={redraw}
                  pickRef={pick}
                  background={c.surface}
                  light={c.light}
                  {...guard}
                />
              )}
            </SafeScene>
          </View>
        </View>
      </GestureDetector>
      <View style={{ position: 'absolute', right: space.sm, top: space.sm }}>
        <SmallButton title={back ? k.seeFront : k.seeBack} onPress={turn} />
      </View>
    </GestureHandlerRootView>
  );
}
